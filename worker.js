export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const url = env.SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return Response.json(
        { status: "error", message: "Supabase secrets belum lengkap" },
        { headers: cors }
      );
    }

    try {
      const response = await fetch(
        url + "/auth/v1/settings",
        { headers: { apikey: key } }
      );

      return Response.json({
        status: response.ok ? "connected" : "error",
        supabase: response.ok ? "Connected" : "Connection failed"
      }, { headers: cors });

    } catch (error) {
      return Response.json({
        status: "error",
        message: error.message
      }, { headers: cors });
    }
  }
};
