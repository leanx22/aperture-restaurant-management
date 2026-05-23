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
  | 'closed';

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
  items: OrderItem[];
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
   */
  async getOrCreateDraft(sessionId: string): Promise<{ success: boolean; order: Order | null }> {
    const existing = await this.getActiveDraft(sessionId);
    if (!existing.success) return { success: false, order: null };
    if (existing.order) return existing;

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
    const orderQ = await this.supabase
      .from('orders')
      .select('id, dining_session_id, status, total_amount, estimated_minutes, sent_at')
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
    const orderQ = await this.supabase
      .from('orders')
      .select('id, dining_session_id, status, total_amount, estimated_minutes, sent_at')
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
}
