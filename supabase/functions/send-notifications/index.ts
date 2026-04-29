import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID")!;
const ONESIGNAL_API_KEY = Deno.env.get("ONESIGNAL_API_KEY")!;
const ONESIGNAL_URL = "https://api.onesignal.com/notifications";

interface NotifyByRolePayload {
  type: "by_role";
  roles: string[];        // ["admin", "supervisor"]
  title: string;
  message: string;
  data?: Record<string, string>;
}

interface NotifyByUserPayload {
  type: "by_user";
  userId: string;         // UUID de supabase (external_id en OneSignal)
  title: string;
  message: string;
  data?: Record<string, string>;
}

type NotifyPayload = NotifyByRolePayload | NotifyByUserPayload;

async function sendNotification(body: object) {
  const res = await fetch(ONESIGNAL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Key ${ONESIGNAL_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  const json = await res.json();

  console.log("OneSignal status:", res.status);
  console.log("OneSignal body:", JSON.stringify(json));

  return json;
}

serve(async (req) => {
  try {
    const payload: NotifyPayload = await req.json();

    const base = {
      app_id: ONESIGNAL_APP_ID,
      target_channel: "push",
      headings: { en: payload.title, es: payload.title },
      contents: { en: payload.message, es: payload.message },
      data: payload.data ?? {},
    };

    let result;

    if (payload.type === "by_role") {
      // Construir filtros OR para múltiples roles
      // [role=admin] OR [role=supervisor]
      const filters = payload.roles.flatMap((role, i) => {
        const filter = { field: "tag", key: "role", relation: "=", value: role };
        return i === 0 ? [filter] : [{ operator: "OR" }, filter];
      });

      result = await sendNotification({ ...base, filters });

    } else if (payload.type === "by_user") {
      result = await sendNotification({
        ...base,
        include_aliases: { external_id: [payload.userId] },
      });
    }

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});