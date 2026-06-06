import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { MenuProduct, ProductType } from '../products/product-service';

export type OrderStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'ready'
  | 'delivered'
  | 'acknowledged'
  | 'bill_requested'
  | 'paid'
  | 'closed';

export type TipPct = 0 | 5 | 10 | 15 | 20;

/**
 * P15: cada cliente registrado juega 3 minijuegos durante la cena. El
 * integrante de P15 persiste el resultado en `orders.discount` como un
 * array jsonb del tipo:
 *
 *   [{"game":"higher-lower","status":"lose"},
 *    {"game":"rock-paper-scissors","status":"win"},
 *    {"game":"simon-says","status":"lose"}]
 *
 * P21 (cuenta) sólo necesita contar cuántos `status === 'win'` hay para
 * derivar el porcentaje aplicado: 0 wins → 0%, 1 → 10%, 2 → 15%, 3 → 20%.
 * Si la columna llega `null` (o array vacío), el cliente no jugó y no
 * tiene descuento.
 */
export interface GameResult {
  game: string;
  status: 'win' | 'lose';
}

export function computeDiscountPctFromGames(results: GameResult[] | string | null | undefined): number {
  let arr: GameResult[] | null = null;
  if (typeof results === 'string') {
    try { arr = JSON.parse(results); } catch { return 0; }
  } else if (Array.isArray(results)) {
    arr = results;
  }
  if (!Array.isArray(arr)) return 0;
  const wins = arr.reduce((acc, r) => acc + (r?.status === 'win' ? 1 : 0), 0);
  switch (wins) {
    case 0: return 0;
    case 1: return 10;
    case 2: return 15;
    default: return 20;
  }
}

export type SectorStatus = 'pending' | 'in_progress' | 'ready' | null;

export type DiscountStatus = 'win' | 'lose' | 'available';

export interface GameAttempt {
  game: 'higher-lower' | 'rock-paper-scissors' | 'simon-says';
  status: 'win' | 'lose';
}

// Ahora la estructura en la base de datos puede ser una lista de intentos
export type OrderDiscount = GameAttempt[];

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: number;
  qty: number;
  unit_price_snapshot: number;
  elaboration_time_snapshot: number;
  product?: MenuProduct;
}

export interface Order {
  id: string;
  dining_session_id: string;
  status: OrderStatus;
  total_amount: number;
  estimated_minutes: number;
  sent_at: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  kitchen_status: SectorStatus;
  bar_status: SectorStatus;
  tip_pct: TipPct | null;
  paid_at: string | null;
  closed_at: string | null;
  discount: GameResult[] | null;
  items: OrderItem[];
}

export interface OrderItemBrief {
  name: string;
  qty: number;
  type: ProductType;
  image_url: string | null;
}

export interface PendingOrderSummary {
  id: string;
  dining_session_id: string;
  table_id: number | null;
  table_photo_url: string | null;
  total_amount: number;
  estimated_minutes: number;
  sent_at: string | null;
  items: OrderItemBrief[];
}

export interface InProgressOrderSummary {
  id: string;
  dining_session_id: string;
  table_id: number | null;
  table_photo_url: string | null;
  status: OrderStatus;
  total_amount: number;
  accepted_at: string | null;
  kitchen_status: SectorStatus;
  bar_status: SectorStatus;
  tip_pct: TipPct | null;
  items: OrderItemBrief[];
}

export type SectorActiveStatus = 'pending' | 'in_progress';
export type SectorNextStatus = 'in_progress' | 'ready';

export interface SectorOrderItem {
  name: string;
  qty: number;
  image_url: string | null;
  elaboration_time: number;
}

export interface SectorOrder {
  id: string;
  dining_session_id: string;
  table_id: number | null;
  table_photo_url: string | null;
  status: SectorActiveStatus;
  accepted_at: string | null;
  items: SectorOrderItem[];
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private supabase = inject(SUPABASE_CLIENT);

  private productImageBucketId = 'product-images';

  /**
   * Recupera el draft activo de la sesión, o crea uno si no existe.
   * Idempotente: gracias al UNIQUE INDEX one_draft_per_session, solo hay uno por sesión.
   * Si dos clientes intentan crear en paralelo, el segundo cae con 23505 (unique_violation)
   * y reintenta el SELECT para devolver el que ganó la carrera.
   *
   * Si hay una order no-cerrada en otro estado (sent/accepted/.../rejected), no
   * creamos un draft fantasma — devolvemos error para que el caller redirija al
   * usuario al pedido activo. Reabrir un rejected pasa por revertRejectedToDraft.
   */
  async getOrCreateDraft(sessionId: string): Promise<{ success: boolean; order: Order | null; error?: string }> {
    const active = await this.getActiveOrderStatusForSession(sessionId);
    if (!active.success) return { success: false, order: null };

    if (active.status === 'draft') {
      return this.getActiveDraft(sessionId);
    }
    if (active.status) {
      return {
        success: false,
        order: null,
        error: 'Ya tenés un pedido activo en esta mesa. Revisalo desde tu mesa.',
      };
    }

    const insert = await this.supabase
      .from('orders')
      .insert({ dining_session_id: sessionId, status: 'draft' })
      .select('id')
      .single();

    if (insert.error) {
      if (insert.error.code === '23505') {
        // Otro flow ya creó el draft entre nuestro SELECT y este INSERT — lo traemos.
        return this.getActiveDraft(sessionId);
      }
      return { success: false, order: null };
    }
    if (!insert.data) {
      return { success: false, order: null };
    }

    return this.getActiveDraft(sessionId);
  }

  /**
   * Trae el draft activo de la sesión con items hidratados (incluyendo producto + imágenes).
   * Si no hay draft, retorna order=null con success=true.
   */
  async getActiveDraft(sessionId: string): Promise<{ success: boolean; order: Order | null }> {
    // 🛠️ MÍNIMO CAMBIO: Agregado 'discount' a la selección
    const orderQ = await this.supabase
      .from('orders')
      .select('id, dining_session_id, status, total_amount, estimated_minutes, sent_at, accepted_by, accepted_at, kitchen_status, bar_status, tip_pct, paid_at, closed_at, discount')
      .eq('dining_session_id', sessionId)
      .eq('status', 'draft')
      .maybeSingle();

    if (orderQ.error) return { success: false, order: null };
    if (!orderQ.data) return { success: true, order: null };

    const order = orderQ.data as Omit<Order, 'items'>;

    const itemsQ = await this.supabase
      .from('order_items')
      .select(`
        id, order_id, product_id, qty, unit_price_snapshot, elaboration_time_snapshot,
        products:product_id (
          id, name, description, price, elaboration_time, type,
          product_images(image_path)
        )
      `)
      .eq('order_id', order.id)
      .order('created_at', { ascending: true });

    if (itemsQ.error || !itemsQ.data) return { success: false, order: null };

    const items: OrderItem[] = itemsQ.data.map((row: any) => ({
      id: row.id,
      order_id: row.order_id,
      product_id: row.product_id,
      qty: row.qty,
      unit_price_snapshot: row.unit_price_snapshot,
      elaboration_time_snapshot: row.elaboration_time_snapshot,
      product: row.products ? this.hydrateProduct(row.products) : undefined,
    }));

    return {
      success: true,
      order: { ...order, items },
    };
  }

  /**
   * Agrega un producto al draft. Si ya existe (UNIQUE order_id+product_id), suma qty.
   * Snapshot precio + tiempo desde el producto actual.
   */
  async addItem(orderId: string, productId: number, qty = 1): Promise<{ success: boolean }> {
    const productQ = await this.supabase
      .from('products')
      .select('price, elaboration_time')
      .eq('id', productId)
      .single();

    if (productQ.error || !productQ.data) return { success: false };

    const existing = await this.supabase
      .from('order_items')
      .select('id, qty')
      .eq('order_id', orderId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing.error) return { success: false };

    if (existing.data) {
      const update = await this.supabase
        .from('order_items')
        .update({ qty: existing.data.qty + qty })
        .eq('id', existing.data.id);
      return { success: !update.error };
    }

    const insert = await this.supabase
      .from('order_items')
      .insert({
        order_id: orderId,
        product_id: productId,
        qty,
        unit_price_snapshot: productQ.data.price,
        elaboration_time_snapshot: productQ.data.elaboration_time,
      });

    return { success: !insert.error };
  }

  /**
   * Actualiza la cantidad de un item. Si qty <= 0, elimina la fila.
   */
  async updateItemQty(itemId: string, qty: number): Promise<{ success: boolean }> {
    if (qty <= 0) {
      const del = await this.supabase
        .from('order_items')
        .delete()
        .eq('id', itemId);
      return { success: !del.error };
    }

    const update = await this.supabase
      .from('order_items')
      .update({ qty })
      .eq('id', itemId);

    return { success: !update.error };
  }

  /**
   * Versión liviana de getActiveOrderForSession para cuando solo necesitamos
   * decidir routing/estado sin renderizar la pantalla del pedido. Evita el
   * round-trip de items + join a products + URLs públicas de storage.
   */
  async getActiveOrderStatusForSession(
    sessionId: string,
  ): Promise<{ success: boolean; status: OrderStatus | null }> {
    const orderQ = await this.supabase
      .from('orders')
      .select('status')
      .eq('dining_session_id', sessionId)
      .neq('status', 'closed')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (orderQ.error) return { success: false, status: null };
    return { success: true, status: orderQ.data?.status ?? null };
  }

  /**
   * Trae el order activo (no-closed) más reciente de la sesión con items hidratados.
   * Cubre tanto draft como sent/accepted/etc. para la vista de estado del cliente.
   * Si no hay order activo, retorna order=null con success=true.
   */
  async getActiveOrderForSession(sessionId: string): Promise<{ success: boolean; order: Order | null }> {
    // 🛠️ MÍNIMO CAMBIO: Agregado 'discount' a la selección
    const orderQ = await this.supabase
      .from('orders')
      .select('id, dining_session_id, status, total_amount, estimated_minutes, sent_at, accepted_by, accepted_at, kitchen_status, bar_status, tip_pct, paid_at, closed_at, discount')
      .eq('dining_session_id', sessionId)
      .neq('status', 'closed')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (orderQ.error) return { success: false, order: null };
    if (!orderQ.data) return { success: true, order: null };

    const order = orderQ.data as Omit<Order, 'items'>;

    const itemsQ = await this.supabase
      .from('order_items')
      .select(`
        id, order_id, product_id, qty, unit_price_snapshot, elaboration_time_snapshot,
        products:product_id (
          id, name, description, price, elaboration_time, type,
          product_images(image_path)
        )
      `)
      .eq('order_id', order.id)
      .order('created_at', { ascending: true });

    if (itemsQ.error || !itemsQ.data) return { success: false, order: null };

    const items: OrderItem[] = itemsQ.data.map((row: any) => ({
      id: row.id,
      order_id: row.order_id,
      product_id: row.product_id,
      qty: row.qty,
      unit_price_snapshot: row.unit_price_snapshot,
      elaboration_time_snapshot: row.elaboration_time_snapshot,
      product: row.products ? this.hydrateProduct(row.products) : undefined,
    }));

    return {
      success: true,
      order: { ...order, items },
    };
  }

  /**
   * Pasa el draft a 'sent'. El trigger SQL notify_order_sent dispara la push a mozos.
   * El .eq('status','draft') previene re-envíos: si el order ya está en sent (race con
   * otro tab o doble tap) el UPDATE matchea 0 filas y reportamos error en vez de
   * fingir éxito.
   */
  async sendOrder(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'sent', sent_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('status', 'draft')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya fue enviado o no se puede modificar.' };
    }
    return { success: true };
  }

  /**
   * Lista de pedidos pendientes (status='sent') de las mesas asignadas a este
   * mozo. Filtra por `dining_sessions.waiter_id = waiterId` resolviendo
   * primero las sessions activas del mozo y luego restringiendo el SELECT
   * de orders a ese conjunto — evita que un mozo vea pendientes de mesas
   * que están bajo otro mozo. Si el mozo no tiene mesas asignadas, devuelve
   * lista vacía con success=true (la UI muestra el empty state).
   *
   * Trae table_id + foto de mesa e items con foto, nombre, qty y type para
   * que la card del tablero renderice todo sin segundo fetch.
   * Ordenados por sent_at asc para atender primero los más viejos.
   */
  async getPendingOrders(waiterId: string): Promise<{ success: boolean; data: PendingOrderSummary[] }> {
    const sessionsQ = await this.supabase
      .from('dining_sessions')
      .select('id')
      .eq('waiter_id', waiterId)
      .is('ended_at', null);

    if (sessionsQ.error) return { success: false, data: [] };
    const sessionIds = (sessionsQ.data ?? []).map((s: any) => s.id);
    if (sessionIds.length === 0) return { success: true, data: [] };

    const q = await this.supabase
      .from('orders')
      .select(`
        id, dining_session_id, total_amount, estimated_minutes, sent_at,
        dining_sessions:dining_session_id (
          table_id,
          tables:table_id ( photo )
        ),
        order_items (
          qty,
          products:product_id (
            name, type,
            product_images ( image_path )
          )
        )
      `)
      .eq('status', 'sent')
      .in('dining_session_id', sessionIds)
      .order('sent_at', { ascending: true });

    if (q.error || !q.data) return { success: false, data: [] };

    const data: PendingOrderSummary[] = q.data.map((row: any) => ({
      id: row.id,
      dining_session_id: row.dining_session_id,
      table_id: row.dining_sessions?.table_id ?? null,
      table_photo_url: this.resolveTablePhotoUrl(row.dining_sessions),
      total_amount: Number(row.total_amount ?? 0),
      estimated_minutes: row.estimated_minutes ?? 0,
      sent_at: row.sent_at,
      items: this.mapOrderItems(row.order_items),
    }));

    return { success: true, data };
  }

  /**
   * Lista de pedidos en curso (accepted/in_progress/ready) que aceptó este mozo.
   * Usado por el segmento "En curso" del tablero del mozo. Trae kitchen_status /
   * bar_status + items hidratados para que la card muestre el avance por sector
   * y el desglose con fotos.
   */
  async getInProgressOrdersForWaiter(
    waiterId: string,
  ): Promise<{ success: boolean; data: InProgressOrderSummary[] }> {
    const q = await this.supabase
      .from('orders')
      .select(`
        id, dining_session_id, status, total_amount, accepted_at, kitchen_status, bar_status, tip_pct,
        dining_sessions:dining_session_id (
          table_id,
          tables:table_id ( photo )
        ),
        order_items (
          qty,
          products:product_id (
            name, type,
            product_images ( image_path )
          )
        )
      `)
      .eq('accepted_by', waiterId)
      .in('status', ['accepted', 'in_progress', 'ready', 'bill_requested', 'paid'])
      .order('accepted_at', { ascending: true });

    if (q.error || !q.data) return { success: false, data: [] };

    const data: InProgressOrderSummary[] = q.data.map((row: any) => ({
      id: row.id,
      dining_session_id: row.dining_session_id,
      table_id: row.dining_sessions?.table_id ?? null,
      table_photo_url: this.resolveTablePhotoUrl(row.dining_sessions),
      status: row.status as OrderStatus,
      total_amount: Number(row.total_amount ?? 0),
      accepted_at: row.accepted_at,
      kitchen_status: row.kitchen_status ?? null,
      bar_status: row.bar_status ?? null,
      tip_pct: (row.tip_pct ?? null) as TipPct | null,
      items: this.mapOrderItems(row.order_items),
    }));

    return { success: true, data };
  }

  private resolveTablePhotoUrl(diningSessionsRow: any): string | null {
    const path = diningSessionsRow?.tables?.photo ?? null;
    if (!path) return null;
    return this.resolvePublicUrl(this.tableImageBucketId, path);
  }

  private mapOrderItems(items: any): OrderItemBrief[] {
    if (!Array.isArray(items)) return [];
    return items.map((it: any) => ({
      name: it.products?.name ?? '',
      qty: it.qty,
      type: (it.products?.type ?? 'dish') as ProductType,
      image_url: this.firstProductImageUrl(it.products),
    }));
  }

  /**
   * Trae una order específica con items hidratados. Usado por el mozo para
   * mostrar el detalle antes de aceptar/rechazar.
   */
  async getOrderById(orderId: string): Promise<{ success: boolean; order: Order | null }> {
    // 🛠️ MÍNIMO CAMBIO: Agregado 'discount' a la selección
    const orderQ = await this.supabase
      .from('orders')
      .select('id, dining_session_id, status, total_amount, estimated_minutes, sent_at, accepted_by, accepted_at, kitchen_status, bar_status, tip_pct, paid_at, closed_at, discount')
      .eq('id', orderId)
      .maybeSingle();

    if (orderQ.error) return { success: false, order: null };
    if (!orderQ.data) return { success: true, order: null };

    const order = orderQ.data as Omit<Order, 'items'>;

    const itemsQ = await this.supabase
      .from('order_items')
      .select(`
        id, order_id, product_id, qty, unit_price_snapshot, elaboration_time_snapshot,
        products:product_id (
          id, name, description, price, elaboration_time, type,
          product_images(image_path)
        )
      `)
      .eq('order_id', order.id)
      .order('created_at', { ascending: true });

    if (itemsQ.error || !itemsQ.data) return { success: false, order: null };

    const items: OrderItem[] = itemsQ.data.map((row: any) => ({
      id: row.id,
      order_id: row.order_id,
      product_id: row.product_id,
      qty: row.qty,
      unit_price_snapshot: row.unit_price_snapshot,
      elaboration_time_snapshot: row.elaboration_time_snapshot,
      product: row.products ? this.hydrateProduct(row.products) : undefined,
    }));

    return { success: true, order: { ...order, items } };
  }

  /**
   * Mozo acepta una order pendiente: status 'sent' → 'accepted'. El trigger SQL
   * derive_sector_status_on_accept calculates kitchen_status/bar_status y los
   * triggers notify_order_accepted_* disparan pushes condicionales a cocina y bar.
   * El filtro por status='sent' protege contra carreras (otro mozo ya la tomó).
   */
  async acceptOrder(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'accepted' })
      .eq('id', orderId)
      .eq('status', 'sent')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya fue procesado por otro mozo.' };
    }
    return { success: true };
  }

  /**
   * Mozo rechaza una order pendiente: status 'sent' → 'rejected'. El trigger SQL
   * notify_order_rejected dispara push al cliente para que revise el pedido.
   */
  async rejectOrder(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'rejected' })
      .eq('id', orderId)
      .eq('status', 'sent')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya fue procesado por otro mozo.' };
    }
    return { success: true };
  }

  /**
   * Mozo marca el pedido como entregado: status 'ready' → 'delivered'. La RLS
   * orders_waiter_deliver exige que sea el mozo del accepted_by. El trigger
   * SQL notify_order_delivered dispara push al cliente para que confirme la
   * recepción. El filtro .eq('status','ready') protege contra carreras (dos
   * mozos entregando en simultáneo, o doble tap sobre la misma card).
   */
  async markOrderDelivered(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'delivered' })
      .eq('id', orderId)
      .eq('status', 'ready')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya cambió de estado. Refrescá la lista.' };
    }
    return { success: true };
  }

  /**
   * Cliente confirma la recepción: status 'delivered' → 'acknowledged'. La RLS
   * orders_owner_acknowledge exige ser dueño de la dining_session. A partir
   * de acknowledged se habilitan encuesta (P20) y pedir cuenta (P21) en el
   * hub. El filtro .eq('status','delivered') asegura que el cliente no pueda
   * confirmar antes de que el mozo haya marcado entregado.
   */
  async acknowledgeDelivery(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'acknowledged' })
      .eq('id', orderId)
      .eq('status', 'delivered')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido todavía no fue entregado. Refrescá y probá de nuevo.' };
    }
    return { success: true };
  }

  /**
   * P21: cliente pide la cuenta. status 'acknowledged' → 'bill_requested'.
   * Dispara notify_bill_requested (mozo by_user + admin/supervisor by_role).
   */
  async requestBill(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'bill_requested' })
      .eq('id', orderId)
      .eq('status', 'acknowledged')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'No pudimos pedir la cuenta. Refrescá y probá de nuevo.' };
    }
    return { success: true };
  }

  /**
   * P21: cliente escanea QR de propina. setea tip_pct sin cambiar status.
   * La RLS orders_owner_set_tip filtra por status='bill_requested' + tip_pct null.
   */
  async setTip(orderId: string, pct: TipPct): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ tip_pct: pct })
      .eq('id', orderId)
      .eq('status', 'bill_requested')
      .is('tip_pct', null)
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'La propina ya quedó registrada. Refrescá la pantalla.' };
    }
    return { success: true };
  }

  /**
   * P21: cliente confirma pago simulado. status 'bill_requested' → 'paid'.
   * RLS orders_owner_pay exige tip_pct seteado. Dispara notify_order_paid
   * (mozo + admin/supervisor). El BEFORE trigger set_bill_timestamps setea paid_at.
   */
  async markPaid(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'paid' })
      .eq('id', orderId)
      .eq('status', 'bill_requested')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'No pudimos registrar el pago. Refrescá y probá de nuevo.' };
    }
    return { success: true };
  }

  /**
   * P22: mozo confirma pago y libera mesa. status 'paid' → 'closed'.
   * RLS orders_waiter_close exige accepted_by=auth.uid(). El AFTER trigger
   * release_table_on_close pasa la mesa a 'available' y cierra dining_session.
   * Dispara notify_order_closed (cliente by_user + admin/supervisor).
   */
  async confirmPaymentAndClose(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'closed' })
      .eq('id', orderId)
      .eq('status', 'paid')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya cambió de estado. Refrescá la lista.' };
    }
    return { success: true };
  }

  /**
   * Cliente revierte un pedido rechazado a 'draft' para corregirlo. La policy
   * orders_owner_update_draft_or_rejected admite esta transición; los items
   * vuelven a ser editables porque order_items_owner_all exige status='draft'.
   */
  async revertRejectedToDraft(orderId: string): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ status: 'draft', sent_at: null })
      .eq('id', orderId)
      .eq('status', 'rejected')
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'No pudimos reabrir el pedido. Refrescá y probá de nuevo.' };
    }
    return { success: true };
  }

  /**
   * Tablero de cocina (P16): orders con kitchen_status pending|in_progress.
   * Items filtrados a dish + dessert; los drinks quedan invisibles para cocina.
   * Ordenados por accepted_at asc para atender primero los más viejos.
   */
  async getKitchenOrders(): Promise<{ success: boolean; data: SectorOrder[] }> {
    return this.getSectorOrders('kitchen');
  }

  /**
   * Tablero de bar (P17): análogo a getKitchenOrders pero con bar_status y
   * type='drink'.
   */
  async getBarOrders(): Promise<{ success: boolean; data: SectorOrder[] }> {
    return this.getSectorOrders('bar');
  }

  private tableImageBucketId = 'tables-images';

  private async getSectorOrders(sector: 'kitchen' | 'bar'): Promise<{ success: boolean; data: SectorOrder[] }> {
    const statusCol = sector === 'kitchen' ? 'kitchen_status' : 'bar_status';
    const allowedTypes: ProductType[] = sector === 'kitchen' ? ['dish', 'dessert'] : ['drink'];

    const q = await this.supabase
      .from('orders')
      .select(`
        id, dining_session_id, kitchen_status, bar_status, accepted_at,
        dining_sessions:dining_session_id (
          table_id,
          tables:table_id ( photo )
        ),
        order_items (
          qty,
          products:product_id (
            name, type, elaboration_time,
            product_images ( image_path )
          )
        )
      `)
      .in(statusCol, ['pending', 'in_progress'])
      .order('accepted_at', { ascending: true });

    if (q.error || !q.data) return { success: false, data: [] };

    const data: SectorOrder[] = q.data.map((row: any) => {
      const items: SectorOrderItem[] = (row.order_items ?? [])
        .filter((it: any) => allowedTypes.includes(it.products?.type))
        .map((it: any) => ({
          name: it.products?.name ?? '',
          qty: it.qty,
          image_url: this.firstProductImageUrl(it.products),
          elaboration_time: it.products?.elaboration_time ?? 0,
        }));

      const tablePhotoPath = row.dining_sessions?.tables?.photo ?? null;

      return {
        id: row.id,
        dining_session_id: row.dining_session_id,
        table_id: row.dining_sessions?.table_id ?? null,
        table_photo_url: tablePhotoPath ? this.resolvePublicUrl(this.tableImageBucketId, tablePhotoPath) : null,
        status: (sector === 'kitchen' ? row.kitchen_status : row.bar_status) as SectorActiveStatus,
        accepted_at: row.accepted_at,
        items,
      };
    });

    return { success: true, data };
  }

  private firstProductImageUrl(product: any): string | null {
    const path = product?.product_images?.[0]?.image_path;
    if (!path) return null;
    return this.resolvePublicUrl(this.productImageBucketId, path);
  }

  private resolvePublicUrl(bucket: string, path: string): string {
    return this.supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  /**
   * Cocina avanza kitchen_status: pending → in_progress → ready. El filtro
   * .eq('kitchen_status', current) protege contra carreras (otro cocinero
   * ya avanzó la orden). El trigger SQL enforce_sector_status_transition
   * valida que el salto sea forward-only.
   */
  async advanceKitchenStatus(
    orderId: string,
    current: SectorActiveStatus,
    next: SectorNextStatus,
  ): Promise<{ success: boolean; error?: string }> {
    return this.advanceSectorStatus(orderId, 'kitchen_status', current, next);
  }

  async advanceBarStatus(
    orderId: string,
    current: SectorActiveStatus,
    next: SectorNextStatus,
  ): Promise<{ success: boolean; error?: string }> {
    return this.advanceSectorStatus(orderId, 'bar_status', current, next);
  }

  private async advanceSectorStatus(
    orderId: string,
    column: 'kitchen_status' | 'bar_status',
    current: SectorActiveStatus,
    next: SectorNextStatus,
  ): Promise<{ success: boolean; error?: string }> {
    const update = await this.supabase
      .from('orders')
      .update({ [column]: next })
      .eq('id', orderId)
      .eq(column, current)
      .select('id');

    if (update.error) return { success: false, error: update.error.message };
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'El pedido ya cambió de estado. Refrescá la lista.' };
    }
    return { success: true };
  }

  private hydrateProduct(row: any): MenuProduct {
    const paths: string[] = (row.product_images ?? []).map((img: any) => img.image_path);
    const imageUrls = paths.map(
      path => this.supabase.storage.from(this.productImageBucketId).getPublicUrl(path).data.publicUrl,
    );
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      price: row.price,
      elaborationTime: row.elaboration_time,
      type: row.type as ProductType,
      imageUrls,
    };
  }

  // =========================================================================
  // MÉTODOS EXCLUSIVOS PARA MANEJAR EL DESCUENTO
  // =========================================================================

  /**
   * Trae únicamente la propiedad 'discount' de una orden específica.
   */
  async getOrderDiscount(orderId: string): Promise<{ success: boolean; discount: OrderDiscount | null; error?: string }> {
    const q = await this.supabase
      .from('orders')
      .select('discount')
      .eq('id', orderId)
      .maybeSingle();

    if (q.error) return { success: false, discount: null, error: q.error.message };
    return { success: true, discount: q.data?.discount as OrderDiscount | null };
  }

/**
   * Actualiza el valor de la columna 'discount' añadiendo el nuevo intento
   * a la lista existente sin borrar los juegos anteriores.
   */
  async updateOrderDiscount(
    orderId: string,
    game: 'higher-lower' | 'rock-paper-scissors' | 'simon-says',
    status: 'win' | 'lose'
  ): Promise<{ success: boolean; error?: string }> {
    
    // 1. Traemos lo que haya actualmente en la base de datos
    const currentDiscountRes = await this.getOrderDiscount(orderId);
    let currentHistory: GameAttempt[] = [];
    
    if (currentDiscountRes.success && currentDiscountRes.discount) {
      const rawDiscount = currentDiscountRes.discount;

      // 2. Control de daños: Parsear si viene como String, o asignar si ya es un Array
      if (typeof rawDiscount === 'string') {
        try {
          currentHistory = JSON.parse(rawDiscount);
        } catch (e) {
          currentHistory = []; // Si el string estaba corrupto o vacío
        }
      } else if (Array.isArray(rawDiscount)) {
        currentHistory = rawDiscount;
      } else if (rawDiscount && typeof rawDiscount === 'object') {
        // Por si acaso quedó guardado alguna vez como objeto { attempts: ... }
        currentHistory = (rawDiscount as any).attempts || [];
      }
    }

    // Asegurarnos de que pase lo que pase, tratemos con un array
    if (!Array.isArray(currentHistory)) {
      currentHistory = [];
    }

    // 3. Modificar o añadir el juego actual en el historial recuperado
    const newAttempt: GameAttempt = { game, status };
    const existingIndex = currentHistory.findIndex(item => item.game === game);

    if (existingIndex !== -1) {
      currentHistory[existingIndex] = newAttempt; // Actualiza si ya existía
    } else {
      currentHistory.push(newAttempt); // Añade si es nuevo
    }

    // 4. Guardar la lista completa actualizada de vuelta en Supabase
    // .select('id') obliga a que devuelva la fila actualizada: si RLS la
    // niega silenciosamente, data viene vacío y reportamos el error en vez
    // de simular éxito.
    const update = await this.supabase
      .from('orders')
      .update({ discount: currentHistory })
      .eq('id', orderId)
      .select('id');

    if (update.error) {
      return { success: false, error: update.error.message };
    }
    if (!update.data || update.data.length === 0) {
      return { success: false, error: 'No se pudo registrar el resultado del juego. Reintentá.' };
    }

    return { success: true };
  }
}