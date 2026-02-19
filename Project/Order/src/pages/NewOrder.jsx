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
    const [categories, setCategories] = useState([]);
    const [selectedLargeCategory, setSelectedLargeCategory] = useState('');
    const [selectedMediumCategory, setSelectedMediumCategory] = useState('');

    // Order State
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [orderDate, setOrderDate] = useState('');
    const [availableItems, setAvailableItems] = useState([]);
    const [orderItems, setOrderItems] = useState({}); // { itemId: quantity }

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [suppliersData, categoriesData] = await Promise.all([
                    db.fetchSuppliers(),
                    db.fetchCategories()
                ]);
                // Deduplicate suppliers by name
                const uniqueSuppliers = Object.values(
                    suppliersData.reduce((acc, current) => {
                        if (!acc[current.name]) {
                            acc[current.name] = current;
                        }
                        return acc;
                    }, {})
                );
                setSuppliers(uniqueSuppliers);
                setCategories(categoriesData);
            } catch (error) {
                console.error("Failed to fetch initial data:", error);
                alert("데이터를 불러오는데 실패했습니다.");
            }
        };
        fetchData();

        // Default to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setOrderDate(tomorrow.toISOString().split('T')[0]);
    }, []);

    // Derived Hierarchical Categories (Copy from Items.jsx, ideally shared util)
    const hierarchicalCategories = React.useMemo(() => {
        const grouped = {};
        categories.forEach(cat => {
            const large = cat.large_category_name || 'Others';

            if (!grouped[large]) {
                grouped[large] = [];
            }
            grouped[large].push(cat);
        });
        return grouped;
    }, [categories]);

    const handleSupplierSelect = async (e) => {
        // supplierId is typically an integer in Supabase if using auto-increment
        // The prompt says "Type Mismatch... sent string 'B.Costco'". 
        // We must ensure we are sending the ID.
        // The value comes from <option value={...}> which is a string in DOM.
        // If the DB column is INT, we might need to parseInt.
        const val = e.target.value;
        const supplierId = val ? parseInt(val, 10) : '';

        setSelectedSupplier(supplierId);

        if (supplierId) {
            try {
                // Fetch items joining categories would be ideal, but getItemsBySupplier usually just gets items
                // The items returned by getItemsBySupplier might not implement the full join unless updated
                // But the service fetches items (select *) so if items has category_id we can filter locally.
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

    const filteredAvailableItems = availableItems.filter(item => {
        if (!selectedLargeCategory && !selectedMediumCategory) return true;

        // Resolve item category
        // item usually has category_id. 
        // We need to look up the category object from 'categories' state using item.category_id
        const cat = categories.find(c => c.id === item.category_id);
        if (!cat) return false; // If no category found but filter is active, exclude it?

        let match = true;
        if (selectedLargeCategory) {
            match = match && cat.large_category_name === selectedLargeCategory;
        }
        if (selectedMediumCategory) {
            match = match && String(cat.id) === String(selectedMediumCategory);
        }
        return match;
    });

    const handleSubmit = async () => {
        const itemsToOrder = Object.entries(orderItems)
            .filter(([_, qty]) => {
                const q = parseInt(qty);
                return !isNaN(q) && q > 0;
            })
            .map(([itemId, qty]) => ({ item_id: itemId, quantity: parseInt(qty) }));

        if (itemsToOrder.length === 0) {
            alert("최소 하나 이상의 상품 수량을 입력해주세요.");
            return;
        }

        try {
            // Remove order_id from insert payload. 
            // Note: If you have a separate string column 'order_id' that acts as a logical ID (e.g. 'o12345'), 
            // and the DB allows it, you can keep it. 
            // BUT the Prompt says "Could not find column order_id" meaning it likely doesn't exist or is not exposed.
            // We'll rely on the auto-generated int ID.

            // Note: db.createOrder in service likely just inserts what we give it.
            // If the schema requires NOT sending 'order_id', we omit it.

            // Orders table only has id, order_date, status, created_at.
            // Use the user's selected supplier
            const supplierIdToUse = selectedSupplier || null;

            const orderPayload = {
                order_date: orderDate,
                status: 'Ordered',
                supplier_id: supplierIdToUse // Added supplier_id as requested
            };

            const newOrder = await db.createOrder(orderPayload);

            // The returned newOrder has the auto-generated 'id' (int)
            const targetOrderId = newOrder.id;

            if (itemsToOrder.length > 0) {
                await Promise.all(itemsToOrder.map(item =>
                    db.addOrderItem(targetOrderId, item)
                ));
            }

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
                            {suppliers.map((s, index) => (
                                <option key={s.id || index} value={s.id}>{s.name}</option>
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
                        // disabled={!selectedSupplier || !orderDate} // Validation removed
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
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setStep(1)}>이전</Button>
                        </div>
                    </div>

                    {/* Category Filters */}
                    <div className="flex flex-col sm:flex-row gap-2">
                        <select
                            className="rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-base h-12 py-2 px-3 flex-1 font-medium"
                            value={selectedLargeCategory}
                            onChange={(e) => {
                                setSelectedLargeCategory(e.target.value);
                                setSelectedMediumCategory('');
                            }}
                        >
                            <option value="">대분류 전체</option>
                            {Object.keys(hierarchicalCategories).map(large => (
                                <option key={large} value={large}>{large}</option>
                            ))}
                        </select>
                        <select
                            className="rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-base h-12 py-2 px-3 flex-1 font-medium"
                            value={selectedMediumCategory}
                            onChange={(e) => setSelectedMediumCategory(e.target.value)}
                            disabled={!selectedLargeCategory}
                        >
                            <option value="">중분류 전체</option>
                            {selectedLargeCategory && hierarchicalCategories[selectedLargeCategory]?.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.medium_category_name}</option>
                            ))}
                        </select>
                    </div>

                    {filteredAvailableItems.length === 0 ? (
                        <p className="text-gray-500 text-center py-8">
                            {availableItems.length === 0 ? "해당 Seller의 상품이 없습니다." : "조건에 맞는 상품이 없습니다."}
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {filteredAvailableItems.map((item, index) => {
                                // Robust ID extraction for Logic
                                const itemId = item.id; // Supabase uses 'id'
                                // Force uniqueness by combining ID and index
                                const key = `item-${item.id}-${index}`;

                                return (
                                    <Card key={key} className="flex justify-between items-center p-3">
                                        <div className="flex-1">
                                            <div className="font-medium">{item.name}</div>
                                            {item.company && <div className="text-xs text-gray-500 mb-0.5">{item.company}</div>}
                                            <div className="text-xs text-gray-500">원가: ${(Number(item.avg_purchase_price) || 0).toFixed(2)}</div>
                                        </div>
                                        <div className="w-24">
                                            <Input
                                                type="number"
                                                min="0"
                                                placeholder="Qty"
                                                value={orderItems[itemId] || ''}
                                                onChange={(e) => handleQuantityChange(itemId, e.target.value)}
                                            />
                                        </div>
                                    </Card>
                                );
                            })}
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
