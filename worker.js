const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request, env) {
    const headers = {
      ...cors,
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    const url = env.SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return Response.json(
        { error: "Konfigurasi Supabase belum lengkap" },
        { status: 500, headers }
      );
    }

    const api = async (path, options = {}) => {
      const response = await fetch(
        `${url}/rest/v1/${path}`,
        {
          ...options,
          headers: {
            "apikey": key,
            "Authorization": `Bearer ${key}`,
            "Content-Type": "application/json",
            "Prefer": "return=representation",
            ...options.headers
          }
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(JSON.stringify(data));
      }

      return data;
    };

    try {
      const requestUrl = new URL(request.url);
      const path = requestUrl.pathname;

      if (path === "/" || path === "/health") {
        return Response.json({
          status: "connected",
          system: "KURO FX AI OFFICE"
        }, { headers });
      }

      if (path === "/employees" && request.method === "GET") {
        const data = await api(
          "ai_employees?select=*&order=name.asc"
        );
        return Response.json(data, { headers });
      }

      if (path === "/tasks" && request.method === "GET") {
        const data = await api(
          "tasks?select=*&order=created_at.desc"
        );
        return Response.json(data, { headers });
      }

      if (path === "/tasks" && request.method === "POST") {
        const body = await request.json();

        if (!body.title) {
          return Response.json(
            { error: "Judul tugas wajib diisi" },
            { status: 400, headers }
          );
        }

        const data = await api("tasks", {
          method: "POST",
          body: JSON.stringify({
            title: body.title,
            description: body.description || "",
            assigned_to: body.assigned_to || "",
            status: "pending",
            priority: body.priority || "normal"
          })
        });

        return Response.json(data, { headers });
      }

      if (path.startsWith("/tasks/") && request.method === "PATCH") {
        const id = path.split("/")[2];
        const body = await request.json();

        const data = await api(
          `tasks?id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(body)
          }
        );

        return Response.json(data, { headers });
      }

      if (path === "/reports" && request.method === "GET") {
        const data = await api(
          "reports?select=*&order=created_at.desc"
        );
        return Response.json(data, { headers });
      }

      // KURO FX AI CHAT
if (path === "/chat" && request.method === "POST") {
  if (!env.AI) {
    return Response.json(
      { error: "Workers AI belum terhubung" },
      { status: 500, headers }
    );
  }

  const body = await request.json();
  const message = String(body.message || "").trim();
  const employee = String(body.employee || "AI Manager");

  if (!message) {
    return Response.json(
      { error: "Pesan tidak boleh kosong" },
      { status: 400, headers }
    );
  }

  if (message.length > 4000) {
    return Response.json(
      { error: "Pesan maksimal 4000 karakter" },
      { status: 400, headers }
    );
  }

  const response = await env.AI.run(
    "@cf/google/gemma-4-26b-a4b-it",
    {
      messages: [
        {
          role: "system",
          content: `Kamu adalah ${employee}, bagian dari KURO FX AI OFFICE.
          Jawab dalam bahasa Indonesia.
          Bersikap profesional, teliti, dan ringkas.
          Jangan mengarang data pasar.
          Jangan menerbitkan atau mengirim sinyal trading tanpa persetujuan CEO.`
        },
        {
          role: "user",
          content: message
        }
      ],
      chat_template_kwargs: {
        enable_thinking: false
      }
    }
  );

  return Response.json({
    success: true,
    employee,
    reply: response.choices?.[0]?.message?.content ?? response.response ?? response.generated_text ?? JSON.stringify(response)
  }, { headers });
}
      return Response.json(
        { error: "Endpoint tidak ditemukan" },
        { status: 404, headers }
      );

    } catch (error) {
      return Response.json(
        { error: "Terjadi kesalahan", detail: error.message },
        { status: 500, headers }
      );
    }
  }
};
