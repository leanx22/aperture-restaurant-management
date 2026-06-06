import { CommonModule } from "@angular/common";
import {
  Component,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { ReactiveFormsModule } from "@angular/forms";
import {
  IonContent,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
} from "@ionic/angular/standalone";
import { AuthShellComponent } from "src/app/shared/ui/auth-shell/auth-shell.component";
import { BrandBackHeaderComponent } from "src/app/shared/ui/brand-back-header/brand-back-header.component";
import { RequestRealtimeService } from "src/app/services/chat/realtime/chatroom-realtime-service";
import { ChatRequestsListComponent } from "./components/chat-requests-list/chat-requests-list.component";
import { ChatWindowComponent } from "src/app/components/chat-window/chat-window.component";
import {
  ChatRoomCardView,
  ChatRoom,
} from "src/app/shared/types/chat/chatRoomTypes";
import { SUPABASE_CLIENT } from "src/app/tokens/supabase/supabase.token";
import { SupaStorageService } from "src/app/services/supabase/storage/supa-storage-service";
import { ChatRoomService } from "src/app/services/chat/database/chatroom-service";
import { MessageService } from "src/app/services/chat/database/message-service";
import { SupaAuthService } from "src/app/services/auth/supa-auth-service";
import { UiFeedbackProcess } from "src/app/services/ui-feedback-process/ui-feedback-process";

import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { switchMap, from } from "rxjs";

@Component({
  selector: "app-waiter-chat",
  templateUrl: "./waiter-chat.page.html",
  styleUrls: ["./waiter-chat.page.scss"],
  standalone: true,
  imports: [
    AuthShellComponent,
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    BrandBackHeaderComponent,
    ChatRequestsListComponent,
    ChatWindowComponent,
  ],
})
export class WaiterChatPage implements OnInit {
  protected readonly requestRealtimeService = inject(RequestRealtimeService);
  private readonly chatRoomService = inject(ChatRoomService);
  private readonly messageService = inject(MessageService);
  private readonly supabase = inject(SUPABASE_CLIENT);
  private readonly authService = inject(SupaAuthService);
  private readonly storageService = inject(SupaStorageService);
  private readonly feedbackService = inject(UiFeedbackProcess);

  selectedTab = signal<"solicitudes" | "chats" | "cerrados">("solicitudes");
  activeChatRoomId = signal<string | null>(null);
  currentUserId = signal<string | null>(null);
  currentUserRole: any = null;

  private chatRoomList$ = toObservable(
    this.requestRealtimeService.chatRoomList,
  );

  private hydratedCards$ = this.chatRoomList$.pipe(
    switchMap((requests) => from(this.loadCardViews(requests))),
  );

  chatRequestsCardViews = toSignal(this.hydratedCards$, {
    initialValue: [] as ChatRoomCardView[],
  });

filteredRequests = computed(() => {
    const tab = this.selectedTab();
    const userId = this.currentUserId();
    let status: "pending" | "active" | "closed" = "pending";

    if (tab === "solicitudes") status = "pending";
    if (tab === "chats") status = "active";
    if (tab === "cerrados") status = "closed";

    const filtered = this.chatRequestsCardViews().filter((r) => {
      if (r.status !== status) return false;
      // En la pestaña "chats" solo mostrar los del mozo logueado
      if (status === "active" && r.waiter_id !== userId) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return timeB - timeA;
    });
  });

  constructor() {
    effect(
      () => {
        const activeId = this.activeChatRoomId();
        const requests = this.requestRealtimeService.chatRoomList();

        if (activeId) {
          const room = requests.find((r) => r.id === activeId);
          if (room && room.status === "closed") {
            this.activeChatRoomId.set(null);
          }
        }
      },
      { allowSignalWrites: true },
    );
  }

  private userCache = new Map<string, { name: string; photo: string }>();

  private async hydrateRequest(room: ChatRoom): Promise<ChatRoomCardView> {
    const cacheKey = room.user_id || room.guest_id || "unknown";

    if (this.userCache.has(cacheKey)) {
      const cached = this.userCache.get(cacheKey)!;
      return {
        chat_room_id: room.id,
        client_name: cached.name,
        client_photo_url: cached.photo,
        table_id: room.table_id,
        head_message: room.head_message,
        waiter_assigned: !!room.waiter_id,
        waiter_id: room.waiter_id,
        status: room.status,
        created_at: room.created_at,
      };
    }
    let client_name = "Cliente";
    let client_photo_url = "https://placehold.co/200x200?text=CL";

    if (room.user_id) {
      const { data } = await this.supabase
        .from("users")
        .select("first_name, last_name, photo")
        .eq("id", room.user_id)
        .single();
      if (data) {
        client_name = `${data.first_name || ""} ${data.last_name || ""}`.trim();
        if (data.photo) {
          const urlResponse = await this.storageService.getUrlFromPath(
            "profile-photos",
            data.photo,
          );
          client_photo_url = urlResponse.data.publicUrl;
        }
      }
    } else if (room.guest_id) {
      const { data } = await this.supabase
        .from("guests")
        .select("name, image_path")
        .eq("user_id", room.guest_id)
        .single();
      if (data) {
        client_name = data.name;
        if (data.image_path) {
          const urlResponse = await this.storageService.getUrlFromPath(
            "guest-profiles",
            data.image_path,
          );
          client_photo_url = urlResponse.data.publicUrl;
        }
      }
    }

    // Guardamos en caché para la próxima vez
    this.userCache.set(cacheKey, {
      name: client_name,
      photo: client_photo_url,
    });

    return {
      chat_room_id: room.id,
      client_name,
      client_photo_url,
      table_id: room.table_id,
      head_message: room.head_message,
      waiter_assigned: !!room.waiter_id,
      waiter_id: room.waiter_id,
      status: room.status,
      created_at: room.created_at,
    };
  }

  private async loadCardViews(
    requests: ChatRoom[],
  ): Promise<ChatRoomCardView[]> {
    try {
      const views = await Promise.all(
        requests.map((req) => this.hydrateRequest(req)),
      );
      return views;
    } catch (error) {
      console.error("Error parsing chat requests:", error);
      return [];
    }
  }

  async ionViewWillEnter() {
    this.currentUserId.set((await this.authService.getUser())?.id ?? null);
    this.currentUserRole = await this.authService.getUserRole();
    await this.requestRealtimeService.loadChatRooms();
    this.requestRealtimeService.connect();
  }

  ionViewWillLeave() {
    this.requestRealtimeService.disconnect();
  }


  ngOnInit() {}

  onTabChange(event: any) {
    this.selectedTab.set(event.detail.value);
    this.activeChatRoomId.set(null);
  }

  async handleRequestAction(event: { id: string; accepted: boolean }) {
    console.log(
      `Request ${event.id} was ${event.accepted ? "accepted" : "rejected"}`,
    );
    const u = await this.authService.getUser();
    if (!u) throw new Error("No hay un usuario activo.");

    try {
      if (event.accepted) {
        await this.chatRoomService.assignWaiterToRoom(event.id, u.id);
        this.selectedTab.set("chats");
        this.activeChatRoomId.set(event.id);
      } else {
        await this.chatRoomService.updateRequestStatus(event.id, "closed");
      }
    } catch (error) {
      console.error("Error handling request action:", error);
    }
  }

  openChat(roomId: string) {
    this.activeChatRoomId.set(roomId);
  }

  closeChatWindow() {
    this.activeChatRoomId.set(null);
  }

  async closeChatRoom() {
    const roomId = this.activeChatRoomId();
    if (!roomId) return;
    this.feedbackService.openModal();
    try {
      const requests = this.requestRealtimeService.chatRoomList();
      const room = requests.find((r) => r.id === roomId);

      if (room && room.status !== "closed") {
        await this.messageService.createMessage({
          content: `[[SYSTEM_CHAT_CLOSED:${this.currentUserRole}]]`,
          sender_id: this.currentUserId()!,
          sender_role: this.currentUserRole,
          room_id: roomId,
        });
        await this.chatRoomService.updateRequestStatus(roomId, "closed");
      } else {
        this.activeChatRoomId.set(null);
      }
    } catch (error: any) {
      this.feedbackService.notifyError(error.message);
    } finally {
      this.feedbackService.closeModal();
    }
  }

  onIonInfinite(event: any) {
    setTimeout(() => {
      event.target.complete();
    }, 1000);
  }
}
