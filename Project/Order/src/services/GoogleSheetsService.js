import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

class SupabaseService {
    // --- Items ---
    async fetchItems() {
        const { data, error } = await supabase
            .from('items')
            .select('*, categories(*)'); // Join to get all category fields (likely 'name' or 'category_name')
        if (error) throw error;
        return data;
    }

    async addItem(itemData) {
        // Remove 'id' if present to let Supabase generate it
        const { id, ...dataToInsert } = itemData;
        const { data, error } = await supabase
            .from('items')
            .insert(dataToInsert)
            .select()
            .single();
        if (error) throw error;
        return data;
    }

    async updateItem(id, itemData) {
        const { data, error } = await supabase
            .from('items')
            .update(itemData)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    }

    async deleteItem(id) {
        const { error } = await supabase
            .from('items')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Suppliers ---
    async fetchSuppliers() {
        const { data, error } = await supabase
            .from('suppliers')
            .select('*');
        if (error) throw error;
        return data;
    }

    // --- Categories ---
    async fetchCategories() {
        const { data, error } = await supabase
            .from('categories')
            .select('*');
        if (error) throw error;
        return data;
    }

    // --- Orders ---
    async fetchOrders() {
        const { data, error } = await supabase
            .from('orders')
            .select('*, supplier:suppliers(name)') // Join with suppliers to get name
        if (error) throw error;
        return data;
    }

    async createOrder(orderData) {
        // Remove 'id'/`order_id` if present to let Supabase generate it, usually.
        // However, the app logic generates a custom 'order_id' (e.g. 'o12345').
        // If the table scheme uses a text PK 'order_id', we pass it.
        // If it uses auto-int 'id', we should probably store 'order_id' as a separate column or change logic.
        // Given Sheety migration, likely 'order_id' exists as a text column. We will pass it.

        const { data, error } = await supabase
            .from('orders')
            .insert(orderData)
            .select()
            .single();
        if (error) throw error;
        return data;
    }

    async updateOrder(id, updates) {
        // Assuming 'id' passed here is the PK.
        // If we are passing the custom order_id ('o...') but the PK is int, this might fail unless we query by order_id.
        // However, standardizing on PK 'id' is safer if possible.
        // Let's assume for now usage matches table structure. 
        // If previously using sheetyId(row id), we now use Supabase 'id'.

        const { data, error } = await supabase
            .from('orders')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        // Fallback: If no rows updated, maybe it was the PK? 
        // Actually, Supabase update returns data.

        if (error) throw error;
        return data;
    }

    async deleteOrder(id) {
        const { error } = await supabase
            .from('orders')
            .delete()
            .eq('id', id); // Consistent with update
        if (error) throw error;
        return true;
    }

    // --- Order Items ---
    async fetchOrderItems() {
        const { data, error } = await supabase
            .from('order_items')
            .select('*');
        if (error) throw error;
        return data;
    }

    async addOrderItem(orderId, itemData) {
        // Construct payload
        const payload = {
            order_id: orderId, // Corrected to order_id as requested
            item_id: itemData.item_id, // Corrected to item_id
            quantity: itemData.quantity, // Corrected to 'quantity'
            actual_purchase_price: 0,
            is_purchased: false,
            // order_item_id? If DB generates UUID/int, we don't send.
            // If the schema requires a custom ID string, we generate it.
            // Let's assume Supabase handles ID.
        };

        const { data, error } = await supabase
            .from('order_items')
            .insert(payload)
            .select()
            .single();
        if (error) throw error;
        return data;
    }

    async updateOrderItem(id, updates) {
        // id here is likely the PK.
        const { data, error } = await supabase
            .from('order_items')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    }

    async deleteOrderItem(id) {
        const { error } = await supabase
            .from('order_items')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Item Suppliers ---
    async fetchItemSuppliers() {
        const { data, error } = await supabase
            .from('item_suppliers')
            .select('*');
        if (error) throw error;
        return data;
    }

    async createItemSupplier(data) {
        const { data: result, error } = await supabase
            .from('item_suppliers')
            .insert(data)
            .select()
            .single();
        if (error) throw error;
        return result;
    }

    async deleteItemSupplier(id) {
        const { error } = await supabase
            .from('item_suppliers')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Complex Operations ---
    async getOrderDetails(orderId) {
        if (!orderId) return null;
        // Fetch order with items using join
        const { data: order, error } = await supabase
            .from('orders')
            .select(`
                *,
                supplier:suppliers(name),
                items:order_items (
                    *,
                    item_def:items (
                        name,
                        company,
                        avg_purchase_price
                    )
                )
            `)
            .eq('id', orderId) // Corrected to 'id' (PK)
            .maybeSingle();

        if (error) throw error;
        if (!order) return null;

        // Flatten structure for UI compatibility if needed
        // The UI expects order.items array.
        // Supabase returns nested objects based on relation names.
        // We aliases 'order_items' to 'items' in the query.

        // Map items to flatten item_def
        const mappedItems = order.items.map(oi => ({
            ...oi,
            item_name: oi.item_def?.name,
            item_company: oi.item_def?.company,
            item_price: oi.item_def?.avg_purchase_price
        }));

        return {
            ...order,
            items: mappedItems
        };
    }

    async getItemsBySupplier(supplierId) {
        // Join items through item_suppliers
        // Use client-side filtering approach for robustness with exact column names

        const { data: itemSuppliers, error: isError } = await supabase
            .from('item_suppliers')
            .select('item_id') // Corrected column name
            .eq('supplier_id', supplierId); // Corrected column name

        if (isError) throw isError;

        const itemIds = itemSuppliers.map(is => is.item_id); // Corrected property access

        if (itemIds.length === 0) return [];

        const { data: items, error: iError } = await supabase
            .from('items')
            .select('*')
            .in('id', itemIds);

        if (iError) throw iError;
        return items;
    }
}

export const db = new SupabaseService();
