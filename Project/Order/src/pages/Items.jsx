import React, { useState, useEffect } from 'react';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import { Search, Plus, Filter, Trash2, Pencil } from 'lucide-react';

const Items = () => {
    const [items, setItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [loading, setLoading] = useState(true);

    // Form State
    const [newItem, setNewItem] = useState({
        name: '',
        category_fk: '',
        selling_price: '',
        avg_purchase_price: '',
        primary_supplier_fk: ''
    });

    const [categories, setCategories] = useState([]);
    const [suppliers, setSuppliers] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [itemsData, categoriesData, suppliersData] = await Promise.all([
                    db.fetchItems(),
                    db.fetchCategories(),
                    db.fetchSuppliers()
                ]);
                setItems(itemsData);
                setCategories(categoriesData);
                setSuppliers(suppliersData);
            } catch (error) {
                console.error("Failed to fetch data:", error);
                alert("데이터를 불러오는데 실패했습니다.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const refreshData = async () => {
        setLoading(true);
        try {
            const itemsData = await db.fetchItems();
            setItems(itemsData);
        } catch (error) {
            console.error("Failed to refresh items:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        const itemData = {
            ...newItem,
            selling_price: newItem.selling_price ? parseFloat(newItem.selling_price) : 0,
            avg_purchase_price: newItem.avg_purchase_price ? parseFloat(newItem.avg_purchase_price) : 0
        };

        try {
            if (editingItem) {
                await db.updateItem(editingItem.item_id, itemData);
            } else {
                await db.addItem(itemData);
            }

            setIsModalOpen(false);
            setEditingItem(null);
            setNewItem({ name: '', category_fk: '', selling_price: '', avg_purchase_price: '', primary_supplier_fk: '' });
            await refreshData();
        } catch (error) {
            console.error("Failed to save item:", error);
            alert("저장에 실패했습니다.");
        }
    };

    const handleEditItem = (item) => {
        setEditingItem(item);
        setNewItem({
            name: item.name,
            category_fk: item.category_fk,
            selling_price: item.selling_price,
            avg_purchase_price: item.avg_purchase_price,
            primary_supplier_fk: item.primary_supplier_fk
        });
        setIsModalOpen(true);
    };

    const handleDeleteItem = async (itemId) => {
        if (window.confirm('정말 삭제하시겠습니까?')) {
            try {
                await db.deleteItem(itemId);
                await refreshData();
            } catch (error) {
                console.error("Failed to delete item:", error);
                alert("삭제에 실패했습니다.");
            }
        }
    };

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getCategoryName = (id) => {
        const cat = categories.find(c => c.category_id === id);
        return cat ? `${cat.large_category_name} > ${cat.medium_category_name}` : 'Unknown';
    };

    const getSupplierName = (id) => {
        const sup = suppliers.find(s => s.supplier_id === id);
        return sup ? sup.name : 'Unknown';
    };

    if (loading && items.length === 0) return <div className="p-4">데이터를 불러오는 중...</div>;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">상품 관리</h2>
                <Button onClick={() => {
                    setEditingItem(null);
                    setNewItem({ name: '', category_fk: '', selling_price: '', avg_purchase_price: '', primary_supplier_fk: '' });
                    setIsModalOpen(true);
                }} size="sm">
                    <Plus size={20} />
                </Button>
            </div>

            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={18} className="text-gray-400" />
                </div>
                <Input
                    placeholder="상품 검색..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="space-y-3 pb-20">
                {filteredItems.map(item => (
                    <Card key={item.item_id} className="flex justify-between items-center">
                        <div>
                            <h3 className="font-medium text-gray-900">{item.name}</h3>
                            <div className="text-xs text-gray-500 mt-1">
                                {getCategoryName(item.category_fk)}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                                {getSupplierName(item.primary_supplier_fk)}
                            </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-2">
                            <div>
                                <div className="font-bold text-gray-900">${item.selling_price.toFixed(2)}</div>
                                <div className="text-xs text-gray-500">원가: ${item.avg_purchase_price.toFixed(2)}</div>
                            </div>
                            <div className="flex gap-1">
                                <Button variant="ghost" size="sm" className="text-blue-500 p-1 h-auto" onClick={() => handleEditItem(item)}>
                                    <Pencil size={16} />
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500 p-1 h-auto" onClick={() => handleDeleteItem(item.item_id)}>
                                    <Trash2 size={16} />
                                </Button>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Simple Modal for Adding Item */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md p-6">
                        <h3 className="text-lg font-bold mb-4">{editingItem ? '상품 수정' : '신규 상품 등록'}</h3>
                        <form onSubmit={handleAddItem} className="space-y-4">
                            <Input
                                label="상품명"
                                value={newItem.name}
                                onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                            />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">카테고리</label>
                                <select
                                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm py-2 px-3 border"
                                    value={newItem.category_fk}
                                    onChange={e => setNewItem({ ...newItem, category_fk: e.target.value })}
                                >
                                    <option value="">카테고리 선택</option>
                                    {categories.map(c => (
                                        <option key={c.category_id} value={c.category_id}>{c.large_category_name} - {c.medium_category_name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label="판매가"
                                    type="number"
                                    step="0.01"
                                    value={newItem.selling_price}
                                    onChange={e => setNewItem({ ...newItem, selling_price: e.target.value })}
                                />
                                <Input
                                    label="원가"
                                    type="number"
                                    step="0.01"
                                    value={newItem.avg_purchase_price}
                                    onChange={e => setNewItem({ ...newItem, avg_purchase_price: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Seller</label>
                                <select
                                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm py-2 px-3 border"
                                    value={newItem.primary_supplier_fk}
                                    onChange={e => setNewItem({ ...newItem, primary_supplier_fk: e.target.value })}
                                >
                                    <option value="">Seller 선택</option>
                                    {suppliers.map(s => (
                                        <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>취소</Button>
                                <Button type="submit">저장</Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Items;
