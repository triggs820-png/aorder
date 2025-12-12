const API_URL = import.meta.env.VITE_GOOGLE_SHEETS_API_URL;

class GoogleSheetsService {
    async _request(endpoint, method = 'GET', body = null) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(`${API_URL}${endpoint}`, options);
            if (!response.ok) {
                throw new Error(`API call failed: ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // --- Items ---
    async fetchItems() {
        const data = await this._request('/item');
        return data.item || data; // Handle { item: [...] } or [...]
    }

    async addItem(itemData) {
        // Generate ID if not provided (though usually API handles ID)
        // For consistency with previous mock, we might generate it or let API do it.
        // Assuming API expects { item: { ... } } or just { ... }
        // Let's assume Sheety structure: { item: { ... } }
        const payload = { item: { ...itemData, item_id: 'i' + Date.now() } };
        return await this._request('/item', 'POST', payload);
    }

    async updateItem(itemId, itemData) {
        // Need to find the row ID or use a filter. 
        // Assuming the API supports updating by a unique column or we have the row ID.
        // For simplicity in this migration, we'll assume we pass the row ID or the API allows filtering.
        // However, standard Sheety/Sheetsu often uses row index or a specific ID column if configured.
        // Let's assume we can pass the item_id to the URL if configured, OR we have to find it first.
        // To keep it simple and robust for a "mock" replacement:
        // We will assume the API endpoint /items/[itemId] works if we treat item_id as the ID, 
        // OR we might need to fetch all, find the row, then update.
        // Let's implement a "find and update" strategy if we don't know the row ID structure.

        // BUT, for this task, let's assume standard REST: PUT /items/[id]
        // We might need to map our 'item_id' to the sheet's 'id' column if they differ.
        // Let's assume the 'itemId' passed here IS the identifier the API needs.
        const payload = { item: itemData };
        return await this._request(`/item/${itemId}`, 'PUT', payload);
    }

    async deleteItem(itemId) {
        return await this._request(`/item/${itemId}`, 'DELETE');
    }

    // --- Suppliers ---
    async fetchSuppliers() {
        const data = await this._request('/supplier');
        return data.supplier || data;
    }

    // --- Categories ---
    async fetchCategories() {
        const data = await this._request('/category');
        return data.category || data;
    }

    // --- Orders ---
    async fetchOrders() {
        const data = await this._request('/order');
        return data.order || data;
    }

    async createOrder(orderData) {
        const orderId = 'o' + Date.now();
        const payload = { order: { ...orderData, order_id: orderId, status: 'Ordered' } };
        const response = await this._request('/order', 'POST', payload);
        return { ...payload.order, ...response }; // Return combined data
    }

    async updateOrder(orderId, updates) {
        const payload = { order: updates };
        return await this._request(`/order/${orderId}`, 'PUT', payload);
    }

    async deleteOrder(orderId) {
        // Also need to delete associated order items?
        // In a real DB, cascade delete. Here, we might need to do it manually.
        // Let's delete the order first.
        await this._request(`/order/${orderId}`, 'DELETE');

        // TODO: Delete associated order items. 
        // Fetch all order items, filter by orderId, delete them.
        // This might be slow, but it's correct for a NoSQL-like sheet structure.
        const allItems = await this.fetchOrderItems();
        const itemsToDelete = allItems.filter(i => i.order_fk === orderId);
        await Promise.all(itemsToDelete.map(item => this.deleteOrderItem(item.id))); // Assuming 'id' is the sheet row ID
    }

    // --- Order Items ---
    async fetchOrderItems() {
        const data = await this._request('/orderItem');
        return data.orderItem || data;
    }

    async addOrderItem(orderId, itemData) {
        const payload = {
            orderItem: {
                order_item_id: 'oi' + Math.random().toString(36).substr(2, 9),
                order_fk: orderId,
                item_fk: itemData.item_id,
                ordered_quantity: itemData.quantity,
                actual_purchase_price: 0,
                is_purchased: false
            }
        };
        return await this._request('/orderItem', 'POST', payload);
    }

    async updateOrderItem(orderItemId, updates) {
        const payload = { orderItem: updates };
        return await this._request(`/orderItem/${orderItemId}`, 'PUT', payload);
    }

    async deleteOrderItem(orderItemId) {
        return await this._request(`/orderItem/${orderItemId}`, 'DELETE');
    }

    // --- Complex Operations ---
    async getOrderDetails(orderId) {
        // Parallel fetch for efficiency
        const [orders, orderItems, items] = await Promise.all([
            this.fetchOrders(),
            this.fetchOrderItems(),
            this.fetchItems()
        ]);

        const order = orders.find(o => o.order_id === orderId);
        if (!order) return null;

        const relevantItems = orderItems
            .filter(oi => oi.order_fk === orderId)
            .map(oi => {
                const itemDef = items.find(i => i.item_id === oi.item_fk);
                return {
                    ...oi,
                    item_name: itemDef?.name,
                    item_price: itemDef?.avg_purchase_price
                };
            });

        return { ...order, items: relevantItems };
    }

    // Helper to get items by supplier (client-side filtering for now)
    async getItemsBySupplier(supplierId) {
        const items = await this.fetchItems();
        return items.filter(item => item.primary_supplier_fk === supplierId);
    }
}

export const db = new GoogleSheetsService();
