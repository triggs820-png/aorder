import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import { ArrowLeft, Save, Trash2, Plus } from 'lucide-react';

const OrderDetail = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [items, setItems] = useState([]);
    const [supplierName, setSupplierName] = useState('');

    // Modal State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [availableItems, setAvailableItems] = useState([]);
    const [selectedModalItems, setSelectedModalItems] = useState(new Set());
    const [modalQuantities, setModalQuantities] = useState({});

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchOrderData();
    }, [orderId, navigate]);

    // Fetch ALL items when modal opens
    useEffect(() => {
        if (isAddModalOpen) {
            fetchAvailableItems();
        }
    }, [isAddModalOpen]);

    const fetchOrderData = async () => {
        setLoading(true);
        try {
            const details = await db.getOrderDetails(orderId);
            if (!details) {
                alert("오더를 찾을 수 없습니다.");
                navigate('/orders');
                return;
            }
            setOrder(details);

            // Map items for UI state
            if (details.items) {
                const mappedItems = details.items.map(i => ({
                    ...i,
                    order_item_id: i.id,
                    // Initialize UI state with DB values or defaults
                    // If purchased_quantity is null (new), default to requested quantity
                    ui_purchased_quantity: i.purchased_quantity !== null && i.purchased_quantity !== undefined ? i.purchased_quantity : i.quantity,
                    ui_purchase_price: i.actual_purchase_price || i.item_price || 0,
                    ui_is_purchased: i.is_purchased || false
                }));
                setItems(mappedItems);
            }

            // Supplier Name Logic
            if (details.supplier && details.supplier.name) {
                setSupplierName(details.supplier.name);
            } else if (details.items && details.items.length > 0) {
                try {
                    const itemSuppliers = await db.fetchItemSuppliers();
                    const allSuppliers = await db.fetchSuppliers();
                    const firstItem = details.items[0];
                    const relation = itemSuppliers.find(is => is.item_id === firstItem.item_id);
                    if (relation) {
                        const sup = allSuppliers.find(s => s.id === relation.supplier_id);
                        setSupplierName(sup ? sup.name : 'Unknown');
                    } else {
                        setSupplierName('Unknown');
                    }
                } catch (e) {
                    setSupplierName('Unknown');
                }
            } else {
                setSupplierName('Unknown');
            }

        } catch (error) {
            console.error("Failed to fetch order details:", error);
            alert("오더 상세 정보를 불러오는데 실패했습니다.");
        } finally {
            setLoading(false);
        }
    };

    const fetchAvailableItems = async () => {
        try {
            const allItems = await db.fetchItems();
            setAvailableItems(allItems);
            setSelectedModalItems(new Set());
        } catch (error) {
            console.error("Failed to fetch available items:", error);
        }
    };

    // Handle Local State Changes (Inputs)
    const handleItemChange = (itemId, field, value) => {
        setItems(prev => prev.map(item =>
            item.order_item_id === itemId ? { ...item, [field]: value } : item
        ));
    };

    const handleCheckboxChange = (itemId) => {
        setItems(prev => prev.map(item =>
            item.order_item_id === itemId ? { ...item, ui_is_purchased: !item.ui_is_purchased } : item
        ));
    };

    // Save All Changes
    const handleSaveOrder = async () => {
        if (!window.confirm("변경사항을 저장하시겠습니까? 구매가가 아이템 원가에 반영됩니다.")) return;

        setSaving(true);
        try {
            // Update Order Date
            if (order) {
                await db.updateOrder(order.id, { order_date: order.order_date });
            }

            // Update Items (Order Items + Master Items)
            const promises = items.map(async (item) => {
                const purchasedQty = parseInt(item.ui_purchased_quantity) || 0;
                const purchasePrice = parseFloat(item.ui_purchase_price) || 0;

                // 1. Update Order Item
                // Using generic update logic. Assuming 'purchased_quantity' column exists.
                await db.updateOrderItem(item.order_item_id, {
                    purchased_quantity: purchasedQty,
                    actual_purchase_price: purchasePrice,
                    is_purchased: item.ui_is_purchased // Use checkbox state
                });

                // 2. Update Master Item Cost (only if price > 0)
                if (item.item_id && purchasePrice > 0) {
                    await db.updateItem(item.item_id, {
                        avg_purchase_price: purchasePrice
                    });
                }
            });

            await Promise.all(promises);

            alert("저장되었습니다.");
            fetchOrderData(); // Refresh
        } catch (error) {
            console.error("Failed to save order:", error);
            alert("저장에 실패했습니다.");
        } finally {
            setSaving(false);
        }
    };

    // Add Item Logic (Enhanced)
    const toggleModalItem = (itemId) => {
        const newSet = new Set(selectedModalItems);
        if (newSet.has(itemId)) {
            newSet.delete(itemId);
            setModalQuantities(prev => {
                const newState = { ...prev };
                delete newState[itemId];
                return newState;
            });
        } else {
            newSet.add(itemId);
            setModalQuantities(prev => ({ ...prev, [itemId]: 1 })); // Default to 1 when selected
        }
        setSelectedModalItems(newSet);
    };

    const handleModalQuantityChange = (itemId, value) => {
        const parsedValue = parseInt(value, 10);
        if (!isNaN(parsedValue) && parsedValue >= 1) {
            setModalQuantities(prev => ({ ...prev, [itemId]: parsedValue }));
        } else if (value === '') {
            setModalQuantities(prev => ({ ...prev, [itemId]: '' })); // Allow empty input temporarily
        }
    };

    const handleAddSelectedItems = async () => {
        if (selectedModalItems.size === 0) return alert("선택된 상품이 없습니다.");

        const itemsToProcess = availableItems.filter(item => selectedModalItems.has(item.id));
        setSaving(true);

        try {
            const promises = itemsToProcess.map(async (item) => {
                const qtyToAdd = modalQuantities[item.id];
                if (!qtyToAdd || qtyToAdd < 1) return; // Skip invalid

                // Check if item already exists in Order
                const existingItem = items.find(i => i.item_id === item.id);

                if (existingItem) {
                    // Update existing item (Merge)
                    // We update the 'quantity' (Requested Qty)
                    const newQty = (parseInt(existingItem.quantity) || 0) + parseInt(qtyToAdd);

                    // We only update 'quantity'. 'purchased_quantity' logic is up to user, 
                    // but typically request increases, purchased qty might flag as pending?
                    // For now just update requested quantity.
                    await db.updateOrderItem(existingItem.order_item_id, {
                        quantity: newQty
                    });
                } else {
                    // Add new item
                    await db.addOrderItem(orderId, {
                        item_id: item.id,
                        quantity: qtyToAdd
                    });
                }
            });

            await Promise.all(promises);

            setIsAddModalOpen(false);
            setSelectedModalItems(new Set());
            setModalQuantities({});
            alert("상품이 추가/합산되었습니다.");
            fetchOrderData(); // Refresh full data
        } catch (error) {
            console.error("Failed to add items:", error);
            alert("상품 추가에 실패했습니다.");
        } finally {
            setSaving(false);
        }
    };

    // Delete Item Logic
    const handleDeleteOrderItem = async (orderItemId) => {
        if (!window.confirm("정말 삭제하시겠습니까?")) return;
        try {
            await db.deleteOrderItem(orderItemId);
            setItems(prev => prev.filter(i => i.order_item_id !== orderItemId));
        } catch (error) {
            console.error("Failed to delete item:", error);
            alert("삭제 실패");
        }
    };

    if (loading) return <div className="p-4">Loading...</div>;
    if (!order) return null;

    return (
        <div className="space-y-6 pb-24">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate('/orders')} className="p-0 mr-2">
                        <ArrowLeft size={24} />
                    </Button>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">오더 상세</h2>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span className="font-medium text-gray-900">{supplierName}</span>
                            <span>•</span>
                            <Input
                                type="date"
                                className="py-0 px-2 h-7 w-36 text-sm"
                                value={order.order_date ? order.order_date.split('T')[0] : ''}
                                onChange={(e) => setOrder({ ...order, order_date: e.target.value })}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Items List */}
            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                {/* Desktop/Tablet Header - Hidden on small mobile if too cramped, but let's try to keep it */}
                <div className="hidden sm:grid grid-cols-12 gap-4 p-4 bg-gray-50 border-b text-sm font-medium text-gray-500">
                    <div className="col-span-5">상품 정보 (구매확정)</div>
                    <div className="col-span-2 text-center">요청 필요 수량</div>
                    <div className="col-span-2 text-center">구매 수량</div>
                    <div className="col-span-2 text-center">구매 단가 ($)</div>
                    <div className="col-span-1 text-center">삭제</div>
                </div>

                <div className="divide-y divide-gray-200">
                    {items.map(item => (
                        <div key={item.order_item_id} className="p-4 sm:grid sm:grid-cols-12 sm:gap-4 sm:items-center flex flex-col gap-3">

                            {/* Product Info & Checkbox */}
                            <div className="col-span-5 flex items-start gap-3">
                                {/* Checkbox */}
                                <div className="flex-shrink-0 pt-0.5">
                                    <input
                                        type="checkbox"
                                        className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500 border-gray-300 cursor-pointer"
                                        checked={item.ui_is_purchased}
                                        onChange={() => handleCheckboxChange(item.order_item_id)}
                                    />
                                </div>
                                {/* Info */}
                                <div>
                                    <div className="font-medium text-gray-900 line-through decoration-gray-400 decoration-2 break-all" style={{ textDecoration: item.ui_is_purchased ? 'line-through' : 'none', color: item.ui_is_purchased ? '#9CA3AF' : '#111827' }}>
                                        {item.item_name}
                                    </div>
                                    {item.item_company && <div className="text-xs text-gray-500 mb-0.5">{item.item_company}</div>}
                                    <div className="text-xs text-gray-500">원가: ${(Number(item.item_price) || 0).toFixed(2)}</div>
                                </div>
                            </div>

                            {/* Mobile Label for Requested */}
                            <div className="flex justify-between items-center sm:hidden">
                                <span className="text-sm text-gray-500">요청 필요 수량</span>
                                <span className="font-medium">{item.quantity}</span>
                            </div>

                            {/* Requested Qty (Desktop) */}
                            <div className="hidden sm:block col-span-2 text-center text-gray-900">
                                {item.quantity}
                            </div>

                            {/* Purchased Qty Input */}
                            <div className="col-span-2 flex items-center justify-between sm:justify-center">
                                <span className="sm:hidden text-sm text-gray-500 mr-2">구매 수량</span>
                                <Input
                                    type="number"
                                    min="0"
                                    className="w-full sm:w-20 text-center"
                                    value={item.ui_purchased_quantity}
                                    onChange={(e) => handleItemChange(item.order_item_id, 'ui_purchased_quantity', e.target.value)}
                                />
                            </div>

                            {/* Purchase Price Input */}
                            <div className="col-span-2 flex items-center justify-between sm:justify-center">
                                <span className="sm:hidden text-sm text-gray-500 mr-2">구매 단가 ($)</span>
                                <div className="relative w-full sm:w-28">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="pl-6 w-full text-right"
                                        value={item.ui_purchase_price}
                                        onChange={(e) => handleItemChange(item.order_item_id, 'ui_purchase_price', e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Delete Button */}
                            <div className="col-span-1 flex justify-end sm:justify-center mt-2 sm:mt-0">
                                <button
                                    onClick={() => handleDeleteOrderItem(item.order_item_id)}
                                    className="text-red-500 hover:bg-red-50 p-2 rounded"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}

                    {items.length === 0 && (
                        <div className="p-8 text-center text-gray-500">
                            오더에 포함된 상품이 없습니다. 버튼을 눌러 상품을 추가하세요.
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Actions */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg pb-safe z-10">
                <div className="max-w-4xl mx-auto flex gap-3">
                    <Button
                        variant="github_secondary"
                        className="flex-1" // Equal width or specific ratio?
                        onClick={() => setIsAddModalOpen(true)}
                    >
                        <Plus size={18} className="mr-2" /> 상품 추가
                    </Button>
                    <Button
                        onClick={handleSaveOrder}
                        className="flex-[2]" // Save button wider
                        disabled={saving}
                    >
                        {saving ? '저장 중...' : (
                            <>
                                <Save size={18} className="mr-2" /> 오더 상세 저장
                            </>
                        )}
                    </Button>
                </div>
            </div>

            {/* Add Item Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md p-6 max-h-[80vh] flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold">상품 추가</h3>
                            <Button variant="ghost" size="sm" onClick={() => setIsAddModalOpen(false)}>닫기</Button>
                        </div>

                        <div className="flex-1 overflow-y-auto min-h-0 space-y-2 mb-4">
                            {availableItems.map(item => {
                                const isExisting = items.some(i => i.item_id === item.id);
                                const isSelected = selectedModalItems.has(item.id);

                                return (
                                    <div
                                        key={item.id}
                                        className={`flex flex-col p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${isSelected ? 'border-primary-500 bg-primary-50' : ''}`}
                                        onClick={() => toggleModalItem(item.id)}
                                    >
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="checkbox"
                                                    className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500 border-gray-300 pointer-events-none"
                                                    checked={isSelected}
                                                    readOnly
                                                />
                                                <div>
                                                    <div className="font-medium flex items-center gap-2">
                                                        {item.name}
                                                        {isExisting && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">보유중</span>}
                                                    </div>
                                                    {item.company && <div className="text-xs text-gray-500 mb-0.5">{item.company}</div>}
                                                    <div className="text-xs text-gray-500">${(Number(item.avg_purchase_price) || 0).toFixed(2)}</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Quantity Input if Selected */}
                                        {isSelected && (
                                            <div className="mt-2 flex items-center gap-2 pl-8" onClick={(e) => e.stopPropagation()}>
                                                <span className="text-sm text-gray-600">추가 수량:</span>
                                                <Input
                                                    type="number"
                                                    min="1"
                                                    className="w-20 py-1 text-sm text-center"
                                                    value={modalQuantities[item.id] || 1}
                                                    onChange={(e) => handleModalQuantityChange(item.id, e.target.value)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {availableItems.length === 0 && (
                                <p className="text-center text-gray-500 py-4">상품이 없습니다.</p>
                            )}
                        </div>

                        <div className="pt-2 border-t mt-auto">
                            <Button className="w-full" onClick={handleAddSelectedItems} disabled={selectedModalItems.size === 0}>
                                {selectedModalItems.size}개 선택 상품 추가/합산
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderDetail;
