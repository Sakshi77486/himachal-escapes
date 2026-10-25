
import api from "./api";

export async function testBackend() {
  try {
    const response = await api.get("/api/health");
    console.log("Backend connected:", response.data);
  } catch (error) {
    console.error("Backend connection failed:", error.message);
  }
}
