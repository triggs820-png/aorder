const STORAGE_KEY = 'convenience_store_db';

const initialData = {
    users: [
        { user_id: 'u1', store_name: 'Downtown Mart', location: '123 Main St', contact: '555-0101' }
    ],
    suppliers: [
        { supplier_id: 's1', name: 'B.Costco', contact_person: 'Manager', phone: '555-0202', email: 'contact@bcostco.com' },
        { supplier_id: 's2', name: 'Harbor', contact_person: 'Manager', phone: '555-0303', email: 'contact@harbor.com' },
        { supplier_id: 's3', name: 'A Whole Sale', contact_person: 'Manager', phone: '555-0404', email: 'contact@awholesale.com' },
        { supplier_id: 's4', name: 'Walmart', contact_person: 'Manager', phone: '555-0505', email: 'contact@walmart.com' }
    ],
    categories: [
        { category_id: 'c1', large_category_name: 'Food', medium_category_name: 'Fresh' },
        { category_id: 'c2', large_category_name: 'Food', medium_category_name: 'Snacks' },
        { category_id: 'c3', large_category_name: 'Beverage', medium_category_name: 'Soft Drinks' },
        { category_id: 'c4', large_category_name: 'Beverage', medium_category_name: 'Alcohol' }
    ],
    items: [
        { item_id: 'i1', name: 'Apple', category_fk: 'c1', selling_price: 1.50, avg_purchase_price: 0.80, primary_supplier_fk: 's1' },
        { item_id: 'i2', name: 'Banana', category_fk: 'c1', selling_price: 0.80, avg_purchase_price: 0.40, primary_supplier_fk: 's1' },
        { item_id: 'i3', name: 'Potato Chips', category_fk: 'c2', selling_price: 3.00, avg_purchase_price: 1.50, primary_supplier_fk: 's2' },
        { item_id: 'i4', name: 'Cola', category_fk: 'c3', selling_price: 2.00, avg_purchase_price: 1.00, primary_supplier_fk: 's3' }
    ],
    orders: [],
    order_items: []
};

class MockDB {
    constructor() {
        this.data = this.load();
    }

    load() {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : initialData;
    }

    save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    }

    // Generic Getters
    getUsers() { return this.data.users; }
    getSuppliers() { return this.data.suppliers; }
    getCategories() { return this.data.categories; }
    getItems() { return this.data.items; }
    getOrders() { return this.data.orders; }
    getOrderItems() { return this.data.order_items; }

    // Specific Methods
    getItemsBySupplier(supplierId) {
        return this.data.items.filter(item => item.primary_supplier_fk === supplierId);
    }

    createOrder(orderData, items) {
        const orderId = 'o' + Date.now();
        const newOrder = {
            order_id: orderId,
            ...orderData,
            status: 'Ordered' // Ordered, Partial, Completed
        };
        this.data.orders.push(newOrder);

        items.forEach(item => {
            this.data.order_items.push({
                order_item_id: 'oi' + Math.random().toString(36).substr(2, 9),
                order_fk: orderId,
                item_fk: item.item_id,
                ordered_quantity: item.quantity,
                actual_purchase_price: 0,
                is_purchased: false
            });
        });

        this.save();
        return newOrder;
    }

    getOrderDetails(orderId) {
        const order = this.data.orders.find(o => o.order_id === orderId);
        if (!order) return null;

        const items = this.data.order_items
            .filter(oi => oi.order_fk === orderId)
            .map(oi => {
                const itemDef = this.data.items.find(i => i.item_id === oi.item_fk);
                return { ...oi, item_name: itemDef?.name, item_price: itemDef?.avg_purchase_price };
            });

        return { ...order, items };
    }

    updateOrderItem(orderItemId, updates) {
        const idx = this.data.order_items.findIndex(oi => oi.order_item_id === orderItemId);
        if (idx !== -1) {
            this.data.order_items[idx] = { ...this.data.order_items[idx], ...updates };
            this.save();
            this.updateOrderStatus(this.data.order_items[idx].order_fk);
        }
    }

    updateOrderStatus(orderId) {
        const items = this.data.order_items.filter(oi => oi.order_fk === orderId);
        const allPurchased = items.every(oi => oi.is_purchased);
        const somePurchased = items.some(oi => oi.is_purchased);

        const orderIdx = this.data.orders.findIndex(o => o.order_id === orderId);
        if (orderIdx !== -1) {
            let newStatus = 'Ordered';
            if (allPurchased) newStatus = 'Completed';
            else if (somePurchased) newStatus = 'Partial';

            this.data.orders[orderIdx].status = newStatus;
            this.save();
        }
    }

    addItem(itemData) {
        const newItem = {
            item_id: 'i' + Date.now(),
            ...itemData
        };
        this.data.items.push(newItem);
        this.save();
        return newItem;
    }

    deleteItem(itemId) {
        this.data.items = this.data.items.filter(item => item.item_id !== itemId);
        this.save();
    }

    deleteOrderItem(orderItemId) {
        const orderItem = this.data.order_items.find(oi => oi.order_item_id === orderItemId);
        if (orderItem) {
            const orderId = orderItem.order_fk;
            this.data.order_items = this.data.order_items.filter(oi => oi.order_item_id !== orderItemId);
            this.save();
            this.updateOrderStatus(orderId);
        }
    }

    updateItem(itemId, updates) {
        const idx = this.data.items.findIndex(i => i.item_id === itemId);
        if (idx !== -1) {
            this.data.items[idx] = { ...this.data.items[idx], ...updates };
            this.save();
        }
    }

    deleteOrder(orderId) {
        this.data.orders = this.data.orders.filter(o => o.order_id !== orderId);
        this.data.order_items = this.data.order_items.filter(oi => oi.order_fk !== orderId);
        this.save();
    }

    addOrderItem(orderId, itemData) {
        const newOrderItem = {
            order_item_id: 'oi' + Math.random().toString(36).substr(2, 9),
            order_fk: orderId,
            item_fk: itemData.item_id,
            ordered_quantity: itemData.quantity,
            actual_purchase_price: 0,
            is_purchased: false
        };
        this.data.order_items.push(newOrderItem);
        this.save();
        this.updateOrderStatus(orderId);
        return newOrderItem;
    }

    updateOrder(orderId, updates) {
        const idx = this.data.orders.findIndex(o => o.order_id === orderId);
        if (idx !== -1) {
            this.data.orders[idx] = { ...this.data.orders[idx], ...updates };
            this.save();
        }
    }
}

export const db = new MockDB();
