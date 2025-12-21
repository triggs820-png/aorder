import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Badge from '../components/Badge';
import { ChevronRight, Trash2 } from 'lucide-react';

const OrderList = () => {
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState({});
    const [loading, setLoading] = useState(true);
    const [purchaseRates, setPurchaseRates] = useState({});

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const ordersData = await db.fetchOrders();

                // Sort by date desc
                ordersData.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));
                setOrders(ordersData);

                // Calculate purchase rates and derive supplier
                const rates = {};
                const orderSupplierMap = {};

                // Fetch helpers
                const allSuppliers = await db.fetchSuppliers();
                const allItemSuppliers = await db.fetchItemSuppliers();
                // Creating a map of item_id -> supplier_id for faster lookup?
                const itemSupplierMap = {};
                allItemSuppliers.forEach(is => {
                    // Assuming one supplier per item for simplification or taking the first
                    if (!itemSupplierMap[is.item_id]) itemSupplierMap[is.item_id] = is.supplier_id;
                });

                const supplierObjMap = {};
                allSuppliers.forEach(s => supplierObjMap[s.id] = s.name);

                for (const order of ordersData) {
                    try {
                        const details = await db.getOrderDetails(order.id);
                        if (!details || details.items.length === 0) {
                            rates[order.id] = '0%';
                            orderSupplierMap[order.id] = 'No Items';
                        } else {
                            const purchasedCount = details.items.filter(i => (i.purchased_quantity || 0) > 0).length;
                            rates[order.id] = Math.round((purchasedCount / details.items.length) * 100) + '%';

                            // Derive Supplier
                            // Priority 1: Direct supplier_id join from fetchOrders
                            if (order.supplier && order.supplier.name) {
                                orderSupplierMap[order.id] = order.supplier.name;
                            } else {
                                // Priority 2: Derive from first item (Legacy/Fallback)
                                const firstItem = details.items[0];
                                const supplierId = itemSupplierMap[firstItem.item_id];
                                orderSupplierMap[order.id] = supplierObjMap[supplierId] || 'Unknown';
                            }
                        }
                    } catch (e) {
                        console.error(`Failed to get details for order ${order.id}`, e);
                        rates[order.id] = 'Error';
                        orderSupplierMap[order.id] = 'Error';
                    }
                }
                setPurchaseRates(rates);
                setSuppliers(orderSupplierMap); // Reuse suppliers state for order->supplierName map

            } catch (error) {
                console.error("Failed to fetch orders:", error);
                alert("오더 목록을 불러오는데 실패했습니다.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const refreshData = async () => {
        setLoading(true);
        try {
            const ordersData = await db.fetchOrders();
            ordersData.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));
            setOrders(ordersData);

            // Recalculate rates (simplified for refresh)
            const rates = {};
            for (const order of ordersData) {
                const details = await db.getOrderDetails(order.id);
                if (!details || details.items.length === 0) {
                    rates[order.id] = '0%';
                } else {
                    const purchasedCount = details.items.filter(i => (i.purchased_quantity || 0) > 0).length;
                    rates[order.id] = Math.round((purchasedCount / details.items.length) * 100) + '%';
                }
            }
            setPurchaseRates(rates);

        } catch (error) {
            console.error("Failed to refresh orders:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteOrder = async (e, orderId) => {
        e.preventDefault(); // Prevent navigation
        if (window.confirm('정말 이 오더를 삭제하시겠습니까?')) {
            try {
                await db.deleteOrder(orderId);
                await refreshData();
            } catch (error) {
                console.error("Failed to delete order:", error);
                alert("오더 삭제에 실패했습니다.");
            }
        }
    };

    const getStatusVariant = (status) => {
        switch (status) {
            case 'Completed': return 'success';
            case 'Partial': return 'warning';
            case 'Ordered': return 'info';
            default: return 'default';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'Completed': return '완료';
            case 'Partial': return '부분 입고';
            case 'Ordered': return '오더됨';
            default: return status;
        }
    };

    if (loading && orders.length === 0) return <div className="p-4">데이터를 불러오는 중...</div>;

    return (
        <div className="space-y-4 pb-20">
            <h2 className="text-xl font-bold text-gray-900">오더 내역</h2>

            {orders.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                    오더 내역이 없습니다. <Link to="/new-order" className="text-primary-600 underline">신규 오더하기</Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {orders.map((order, index) => (
                        <Link key={order.id || index} to={`/orders/${order.id}`}>
                            <Card className={`flex justify-between items-center hover:bg-gray-50 transition-colors ${order.status === 'Completed' ? 'bg-gray-50' : ''}`}>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-bold text-gray-900">{suppliers[order.id] || 'Loading...'}</span>
                                        <Badge variant={getStatusVariant(order.status)}>{getStatusLabel(order.status)}</Badge>
                                    </div>
                                    <div className="text-sm text-gray-500">
                                        {order.order_date ? new Date(order.order_date).toLocaleDateString() : 'Unknown Date'}
                                        <span className="mx-2">•</span>
                                        <span className="text-gray-600">
                                            구매율: {purchaseRates[order.id] || '...'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={(e) => handleDeleteOrder(e, order.id)}
                                        className="text-red-500 p-2 hover:bg-red-50 rounded-full z-10"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                    <ChevronRight className="text-gray-400" size={20} />
                                </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};

export default OrderList;
