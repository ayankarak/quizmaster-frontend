import api from "./api";

const AdminService = {
  async getDashboard() {
    const response = await api.get("/admin/dashboard");
    return response.data;
  },
};

export default AdminService;
