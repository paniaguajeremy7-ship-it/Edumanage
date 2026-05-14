// src/lib/pocketbaseClient.js
// Cliente Mock corregido con la función onChange para evitar la pantalla en blanco

const mockCollection = {
  getFullList: async () => [],
  getList: async () => ({ items: [], totalItems: 0 }),
  getOne: async () => ({}),
  create: async (data) => data,
  update: async (id, data) => data,
  delete: async () => true,
  subscribe: () => () => {},
  unsubscribe: () => {},
};

const pb = {
  collection: () => mockCollection,
  authStore: {
    isValid: true,
    token: "mock_token",
    model: { id: "mock_user", role: "admin", email: "admin@school.com" },
    clear: () => {},
    // Agregamos la función faltante que causaba el error en AuthContext
    onChange: (callback) => {
      // Ejecuta el callback una vez de inmediato para simular que el usuario ya inició sesión
      callback("mock_token", { id: "mock_user", role: "admin", email: "admin@school.com" });
      return () => {}; // Retorna una función de desuscripción vacía
    },
  },
};

export default pb;
