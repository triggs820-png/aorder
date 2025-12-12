import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import { ArrowLeft, Save, CheckCircle, Trash2, Plus } from 'lucide-react';

const OrderDetail = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [items, setItems] = useState([]);
    const [supplierName, setSupplierName] = useState('');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [availableItems, setAvailableItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const details = await db.getOrderDetails(orderId);
                if (details) {
                    setOrder(details);
                    setItems(details.items);

                    const suppliers = await db.fetchSuppliers();
                    const supplier = suppliers.find(s => s.supplier_id === details.supplier_fk);
                    setSupplierName(supplier ? supplier.name : 'Unknown');

                    if (details.supplier_fk) {
                        const itemsBySupplier = await db.getItemsBySupplier(details.supplier_fk);
                        setAvailableItems(itemsBySupplier);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch order details:", error);
                alert("오더 상세 정보를 불러오는데 실패했습니다.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [orderId]);

    const handleItemUpdate = async (itemId, field, value, shouldSave = false) => { // Made async
        // Optimistic update
        setItems(prev => prev.map(item =>
            item.order_item_id === itemId ? { ...item, [field]: value } : item
        ));

        if (shouldSave) {
            try {
                const updatedItem = items.find(item => item.order_item_id === itemId);
                // Merge with new value for the payload
                const payloadItem = { ...updatedItem, [field]: value };

                if (payloadItem) {
                    await GoogleSheetsService.updateOrderItem(itemId, { // Changed db to GoogleSheetsService
                        is_purchased: payloadItem.is_purchased,
                        actual_purchase_price: parseFloat(payloadItem.actual_purchase_price) || 0,
                        ordered_quantity: parseInt(payloadItem.ordered_quantity) || 0
                    });
                }
            } catch (error) {
                console.error("Failed to update item:", error);
                // Revert or alert? For now alert.
                alert("저장에 실패했습니다.");
            }
        }
    };

    const handleBack = () => {
        navigate('/orders');
    };

    const handleDateChange = async (e) => {
        const newDate = e.target.value;
        setOrder({ ...order, order_date: newDate });
        try {
            await db.updateOrder(orderId, {
                order_date: newDate
            });
        } catch (error) {
            console.error("Failed to update date:", error);
            alert("날짜 저장에 실패했습니다.");
        }
    };

    const handleDeleteOrderItem = async (orderItemId) => {
        if (window.confirm('이 상품을 오더에서 삭제하시겠습니까?')) {
            try {
                await db.deleteOrderItem(orderItemId);
                // Refresh local state
                const updatedItems = items.filter(item => item.order_item_id !== orderItemId);
                setItems(updatedItems);
            } catch (error) {
                console.error("Failed to delete item:", error);
                alert("삭제에 실패했습니다.");
            }
        }
    };

    const handleAddItemToOrder = async (item) => {
        try {
            const newItem = await db.addOrderItem(orderId, { item_id: item.item_id, quantity: 1 });
            // We need to fetch the item definition again or use the one we have
            // The newItem returned from addOrderItem might not have item_name/price if the API doesn't join.
            // So we enrich it manually using the 'item' passed in.
            const enrichedItem = { ...newItem, item_name: item.name, item_price: item.avg_purchase_price };

            setItems(prev => [...prev, enrichedItem]);
            setIsAddModalOpen(false);
        } catch (error) {
            console.error("Failed to add item:", error);
            alert("상품 추가에 실패했습니다.");
        }
    };

    if (loading) return <div className="p-4">데이터를 불러오는 중...</div>;
    if (!order) return <div className="p-4">오더를 찾을 수 없습니다.</div>;

    return (
        <div className="space-y-6 pb-24">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate('/orders')} className="p-0 mr-2">
                        <ArrowLeft size={24} />
                    </Button>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">오더 상세</h2>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>{supplierName}</span>
                            <span>•</span>
                            <Input
                                type="date"
                                value={order.order_date.split('T')[0]}
                                onChange={handleDateChange}
                                className="py-0 px-2 h-6 text-sm w-32"
                            />
                        </div>
                    </div>
                </div>
                <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
                    <Plus size={18} className="mr-1" /> 상품 추가
                </Button>
            </div>

            <div className="space-y-3">
                {items.map(item => (
                    <Card key={item.order_item_id} className={`transition-colors ${item.is_purchased ? 'bg-green-50 border-green-200' : ''}`}>
                        <div className="flex items-start gap-3">
                            <div className="pt-1">
                                <input
                                    type="checkbox"
                                    className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500 border-gray-300"
                                    checked={item.is_purchased}
                                    onChange={(e) => handleItemUpdate(item.order_item_id, 'is_purchased', e.target.checked, true)}
                                />
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between">
                                    <h3 className="font-medium text-gray-900">{item.item_name}</h3>
                                    <div className="flex items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <span className="text-sm font-medium text-gray-600">Qty:</span>
                                            <Input
                                                type="number"
                                                min="1"
                                                className="w-16 py-1 px-2 text-sm"
                                                value={item.ordered_quantity}
                                                onChange={(e) => handleItemUpdate(item.order_item_id, 'ordered_quantity', e.target.value, false)}
                                                onBlur={(e) => handleItemUpdate(item.order_item_id, 'ordered_quantity', e.target.value, true)}
                                            />
                                        </div>
                                        <button
                                            onClick={() => handleDeleteOrderItem(item.order_item_id)}
                                            className="text-red-500 p-1 hover:bg-red-50 rounded"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                {item.is_purchased && (
                                    <div className="mt-2 animate-in fade-in slide-in-from-top-1">
                                        <label className="text-xs text-gray-500 block mb-1">실제 입고가</label>
                                        <Input
                                            type="number"
                                            size="sm"
                                            className="py-1 text-sm"
                                            value={item.actual_purchase_price || item.item_price}
                                            onChange={(e) => handleItemUpdate(item.order_item_id, 'actual_purchase_price', e.target.value, false)}
                                            onBlur={(e) => handleItemUpdate(item.order_item_id, 'actual_purchase_price', e.target.value, true)}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg pb-safe">
                <div className="max-w-md mx-auto">
                    <Button className="w-full" onClick={handleBack}>
                        <ArrowLeft size={18} className="mr-2" /> 목록으로
                    </Button>
                </div>
            </div>

            {/* Add Item Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md p-6 max-h-[80vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold">상품 추가</h3>
                            <Button variant="ghost" size="sm" onClick={() => setIsAddModalOpen(false)}>닫기</Button>
                        </div>
                        <div className="space-y-2">
                            {availableItems.map(item => {
                                const isAlreadyInOrder = items.some(i => i.item_fk === item.item_id);
                                if (isAlreadyInOrder) return null;
                                return (
                                    <div key={item.item_id} className="flex justify-between items-center p-3 border rounded-lg hover:bg-gray-50">
                                        <div>
                                            <div className="font-medium">{item.name}</div>
                                            <div className="text-xs text-gray-500">${item.avg_purchase_price.toFixed(2)}</div>
                                        </div>
                                        <Button size="sm" onClick={() => handleAddItemToOrder(item)}>추가</Button>
                                    </div>
                                );
                            })}
                            {availableItems.filter(item => !items.some(i => i.item_fk === item.item_id)).length === 0 && (
                                <p className="text-center text-gray-500 py-4">추가할 수 있는 상품이 없습니다.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderDetail;
