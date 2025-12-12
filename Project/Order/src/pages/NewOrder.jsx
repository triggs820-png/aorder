import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import { ChevronRight, Save } from 'lucide-react';

const NewOrder = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [suppliers, setSuppliers] = useState([]);

    // Order State
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [orderDate, setOrderDate] = useState('');
    const [availableItems, setAvailableItems] = useState([]);
    const [orderItems, setOrderItems] = useState({}); // { itemId: quantity }

    useEffect(() => {
        const fetchSuppliers = async () => {
            try {
                const suppliersData = await db.fetchSuppliers();
                setSuppliers(suppliersData);
            } catch (error) {
                console.error("Failed to fetch suppliers:", error);
                alert("Seller 목록을 불러오는데 실패했습니다.");
            }
        };
        fetchSuppliers();

        // Default to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setOrderDate(tomorrow.toISOString().split('T')[0]);
    }, []);

    const handleSupplierSelect = async (e) => {
        const supplierId = e.target.value;
        setSelectedSupplier(supplierId);
        if (supplierId) {
            try {
                const items = await db.getItemsBySupplier(supplierId);
                setAvailableItems(items);
                // Reset quantities
                setOrderItems({});
            } catch (error) {
                console.error("Failed to fetch items:", error);
                alert("상품 목록을 불러오는데 실패했습니다.");
            }
        } else {
            setAvailableItems([]);
        }
    };

    const handleQuantityChange = (itemId, qty) => {
        setOrderItems(prev => ({
            ...prev,
            [itemId]: parseInt(qty) || 0
        }));
    };

    const handleSubmit = async () => {
        if (!selectedSupplier || !orderDate) return;

        const itemsToOrder = Object.entries(orderItems)
            .filter(([_, qty]) => qty > 0)
            .map(([itemId, qty]) => ({ item_id: itemId, quantity: qty }));

        if (itemsToOrder.length === 0) {
            alert("최소 하나 이상의 상품을 선택해주세요.");
            return;
        }

        try {
            const newOrder = await db.createOrder({
                order_date: orderDate,
                supplier_fk: selectedSupplier,
                user_fk: 'u1' // Hardcoded for now
            });

            // Add order items
            // Note: In a real transaction, this should be atomic.
            // Here we do best effort.
            await Promise.all(itemsToOrder.map(item =>
                db.addOrderItem(newOrder.order_id, item)
            ));

            navigate('/orders');
        } catch (error) {
            console.error("Failed to create order:", error);
            alert("오더 생성에 실패했습니다.");
        }
    };

    return (
        <div className="space-y-6 pb-20">
            <h2 className="text-xl font-bold text-gray-900">신규 오더</h2>

            {/* Step 1: Basic Info */}
            <Card className={step === 1 ? 'block' : 'hidden'}>
                <h3 className="font-semibold text-lg mb-4">1. Seller 및 날짜 선택</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Seller</label>
                        <select
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm py-2 px-3 border"
                            value={selectedSupplier}
                            onChange={handleSupplierSelect}
                        >
                            <option value="">Seller 선택</option>
                            {suppliers.map(s => (
                                <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>
                            ))}
                        </select>
                    </div>
                    <Input
                        label="오더 일자"
                        type="date"
                        value={orderDate}
                        onChange={(e) => setOrderDate(e.target.value)}
                    />
                    <div className="flex justify-end mt-4">
                        <Button
                            onClick={() => setStep(2)}
                            disabled={!selectedSupplier || !orderDate}
                        >
                            다음 <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Step 2: Select Items */}
            {step === 2 && (
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-lg">2. 상품 선택</h3>
                        <Button variant="secondary" size="sm" onClick={() => setStep(1)}>이전</Button>
                    </div>

                    {availableItems.length === 0 ? (
                        <p className="text-gray-500 text-center py-8">해당 Seller의 상품이 없습니다.</p>
                    ) : (
                        <div className="space-y-3">
                            {availableItems.map(item => (
                                <Card key={item.item_id} className="flex justify-between items-center p-3">
                                    <div className="flex-1">
                                        <div className="font-medium">{item.name}</div>
                                        <div className="text-xs text-gray-500">원가: ${item.avg_purchase_price.toFixed(2)}</div>
                                    </div>
                                    <div className="w-24">
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="Qty"
                                            value={orderItems[item.item_id] || ''}
                                            onChange={(e) => handleQuantityChange(item.item_id, e.target.value)}
                                        />
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}

                    <div className="fixed bottom-20 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg">
                        <div className="max-w-md mx-auto">
                            <Button className="w-full" onClick={handleSubmit}>
                                <Save size={18} className="mr-2" /> 오더 요청
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NewOrder;
