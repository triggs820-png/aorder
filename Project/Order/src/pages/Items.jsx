import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../services/GoogleSheetsService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import { Search, Plus, Trash2, Pencil, Package, DollarSign, Tag } from 'lucide-react';

const Items = () => {
    const [items, setItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [loading, setLoading] = useState(true);

    // Form State
    const [newItem, setNewItem] = useState({
        name: '',
        company: '',
        category_id: '',
        selling_price: '',
        avg_purchase_price: '',
    });

    // Hierarchical Category State for Form
    const [selectedLargeCategory, setSelectedLargeCategory] = useState('');

    const [categories, setCategories] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [selectedSupplierIds, setSelectedSupplierIds] = useState([]);
    const [itemSuppliers, setItemSuppliers] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [itemsData, categoriesData, suppliersData, itemSuppliersData] = await Promise.all([
                    db.fetchItems(),
                    db.fetchCategories(),
                    db.fetchSuppliers(),
                    db.fetchItemSuppliers()
                ]);

                setItems(itemsData);
                setCategories(categoriesData);
                setSuppliers(suppliersData);
                setItemSuppliers(itemSuppliersData);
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
            const [itemsData, itemSuppliersData] = await Promise.all([
                db.fetchItems(),
                db.fetchItemSuppliers()
            ]);
            setItems(itemsData);
            setItemSuppliers(itemSuppliersData);
        } catch (error) {
            console.error("Failed to refresh items:", error);
        } finally {
            setLoading(false);
        }
    };

    // Derived Hierarchical Categories
    const hierarchicalCategories = useMemo(() => {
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



    const handleAddItem = async (e) => {
        e.preventDefault();

        const itemData = {
            name: newItem.name,
            company: newItem.company,
            category_id: newItem.category_id,
            selling_price: newItem.selling_price ? parseFloat(newItem.selling_price) : 0,
            avg_purchase_price: newItem.avg_purchase_price ? parseFloat(newItem.avg_purchase_price) : 0,
        };

        try {
            let savedItem;
            if (editingItem) {
                savedItem = await db.updateItem(editingItem.id, itemData);
            } else {
                savedItem = await db.addItem(itemData);
            }

            const savedItemId = savedItem.id;

            const currentRelations = itemSuppliers.filter(is => is.item_id === savedItemId);
            const currentSupplierIds = currentRelations.map(is => is.supplier_id);

            const toAdd = selectedSupplierIds.filter(id => !currentSupplierIds.includes(id));
            const toDelete = currentRelations.filter(is => !selectedSupplierIds.includes(is.supplier_id));

            const promises = [];

            toAdd.forEach(supplierId => {
                promises.push(db.createItemSupplier({
                    item_id: savedItemId,
                    supplier_id: supplierId
                }));
            });

            toDelete.forEach(relation => {
                promises.push(db.deleteItemSupplier(relation.id));
            });

            await Promise.all(promises);

            setIsModalOpen(false);
            setEditingItem(null);
            setNewItem({ name: '', company: '', category_id: '', selling_price: '', avg_purchase_price: '' });
            setSelectedLargeCategory('');
            setSelectedSupplierIds([]);
            await refreshData();
        } catch (error) {
            console.error("Failed to save item:", error);
            alert("저장에 실패했습니다.");
        }
    };

    const handleEditItem = (item) => {
        setEditingItem(item);

        const relations = itemSuppliers.filter(is => is.item_id === item.id);
        const supplierIds = relations.map(is => is.supplier_id);

        let large = '';
        const currentCatId = item.category_id;
        if (currentCatId) {
            const cat = categories.find(c => c.id === currentCatId);
            if (cat) {
                large = cat.large_category_name || '';
            }
        }
        setSelectedLargeCategory(large);

        setNewItem({
            name: item.name,
            company: item.company || '',
            category_id: currentCatId || '',
            selling_price: item.selling_price || '',
            avg_purchase_price: item.avg_purchase_price || '',
        });
        setSelectedSupplierIds(supplierIds);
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

    const handleSupplierCheckboxChange = (supplierId) => {
        setSelectedSupplierIds(prev => {
            if (prev.includes(supplierId)) {
                return prev.filter(id => id !== supplierId);
            } else {
                return [...prev, supplierId];
            }
        });
    };

    // Filter State
    const [filterLargeCategory, setFilterLargeCategory] = useState('');
    const [filterMediumCategory, setFilterMediumCategory] = useState('');

    const filteredItems = items.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.company && item.company.toLowerCase().includes(searchTerm.toLowerCase()));

        let largeMatch = true;
        let mediumMatch = true;

        if (filterLargeCategory || filterMediumCategory) {
            let cat = null;
            if (item.categories && !Array.isArray(item.categories)) {
                cat = item.categories;
            } else if (Array.isArray(item.categories) && item.categories.length > 0) {
                cat = item.categories[0];
            } else {
                cat = categories.find(c => c.id === item.category_id);
            }

            if (filterLargeCategory) {
                largeMatch = cat?.large_category_name === filterLargeCategory;
            }
            if (filterMediumCategory) {
                mediumMatch = String(cat?.id) === String(filterMediumCategory);
            }
        }

        return matchesSearch && largeMatch && mediumMatch;
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const getCategoryDisplay = (item) => {
        let catData = item.categories;
        if (Array.isArray(catData)) {
            catData = catData.length > 0 ? catData[0] : null;
        }

        if (!catData && (item.category_id || item.category_fk)) {
            const cid = item.category_id || item.category_fk;
            catData = categories.find(c => c.id === cid);
        }

        if (catData) {
            return (
                <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-md mb-2 w-fit">
                    <Tag size={12} className="text-gray-400" />
                    <span className="font-medium text-gray-700">{catData.large_category_name}</span>
                    <span className="text-gray-300">/</span>
                    <span className="text-gray-600">{catData.medium_category_name}</span>
                </div>
            );
        }

        return <div className="text-xs text-gray-400 mb-2">카테고리 없음</div>;
    };

    const getSupplierName = (item) => {
        const relations = itemSuppliers.filter(is => is.item_id === item.id);
        if (relations.length === 0) return '공급처 없음';

        const names = relations.map(r => {
            const s = suppliers.find(sup => sup.id === r.supplier_id);
            return s ? s.name : 'Unknown';
        });

        return names.join(', ');
    };

    const getMarginInfo = (item) => {
        const selling = item.selling_price || 0;
        const cost = item.avg_purchase_price || 0;

        if (cost <= 0) return { rate: 0, variant: 'default' };

        const rate = ((selling - cost) / cost) * 100;
        let variant = 'default';
        if (rate >= 30) variant = 'success';
        else if (rate >= 10) variant = 'info';
        else if (rate > 0) variant = 'warning';
        else variant = 'danger';

        return { rate: rate.toFixed(1), variant };
    };

    if (loading && items.length === 0) return (
        <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">상품 관리</h2>
                    <p className="text-sm text-gray-500 mt-1">전체 상품 목록 및 재고/가격 관리</p>
                </div>
                <Button onClick={() => {
                    setEditingItem(null);
                    setNewItem({ name: '', company: '', category_id: '', selling_price: '', avg_purchase_price: '' });
                    setSelectedLargeCategory('');
                    setSelectedSupplierIds([]);
                    setIsModalOpen(true);
                }} className="shadow-sm">
                    <Plus size={18} className="mr-1.5" />
                    상품 등록
                </Button>
            </div>

            {/* Search & Filter Bar */}
            <Card className="p-4 border-gray-200 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-4">
                    <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <Search size={18} className="text-gray-400" />
                        </div>
                        <Input
                            placeholder="상품명, 제조사, 공급처 등으로 검색..."
                            className="pl-10 h-11 bg-gray-50 border-transparent focus:bg-white transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-3 w-full lg:w-auto">
                        <select
                            className="flex-1 lg:w-48 rounded-lg border-gray-200 bg-gray-50 text-gray-700 text-sm h-11 px-4 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none cursor-pointer"
                            value={filterLargeCategory}
                            onChange={(e) => {
                                setFilterLargeCategory(e.target.value);
                                setFilterMediumCategory('');
                            }}
                        >
                            <option value="">전체 대분류</option>
                            {Object.keys(hierarchicalCategories).map(large => (
                                <option key={large} value={large}>{large}</option>
                            ))}
                        </select>
                        <select
                            className="flex-1 lg:w-48 rounded-lg border-gray-200 bg-gray-50 text-gray-700 text-sm h-11 px-4 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none cursor-pointer disabled:opacity-50"
                            value={filterMediumCategory}
                            onChange={(e) => setFilterMediumCategory(e.target.value)}
                            disabled={!filterLargeCategory}
                        >
                            <option value="">전체 중분류</option>
                            {filterLargeCategory && hierarchicalCategories[filterLargeCategory]?.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.medium_category_name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </Card>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-20">
                {filteredItems.map((item, index) => {
                    const margin = getMarginInfo(item);
                    return (
                        <Card key={item.id || index} className="group relative hover:shadow-md transition-all duration-200 border-gray-200 overflow-hidden flex flex-col">
                            {/* Action Buttons - Visible on Hover (Desktop) or Always (Touch potentially, but hover works well for desktop app) */}
                            <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                <button
                                    onClick={() => handleEditItem(item)}
                                    className="p-1.5 bg-white text-blue-600 rounded-md shadow-sm border border-gray-100 hover:bg-blue-50"
                                >
                                    <Pencil size={14} />
                                </button>
                                <button
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="p-1.5 bg-white text-red-600 rounded-md shadow-sm border border-gray-100 hover:bg-red-50"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>

                            <div className="p-1 flex-1">
                                {getCategoryDisplay(item)}

                                <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-1" title={item.name}>
                                    {item.name}
                                </h3>
                                {item.company && (
                                    <div className="text-xs text-gray-500 mb-1">{item.company}</div>
                                )}

                                <div className="text-xs text-gray-500 mb-4 flex items-center gap-1">
                                    <Package size={12} />
                                    <span className="truncate">{getSupplierName(item)}</span>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-500">판매가</span>
                                        <span className="font-bold text-gray-900">${(item.selling_price || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-400">원가</span>
                                        <span className="text-gray-600">${(item.avg_purchase_price || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="pt-2 border-t border-gray-200 flex justify-between items-center">
                                        <span className="text-xs font-medium text-gray-500">마진율</span>
                                        <Badge variant={margin.variant}>{margin.rate}%</Badge>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    );
                })}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl transform transition-all max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-xl font-bold text-gray-900">{editingItem ? '상품 수정' : '새 상품 등록'}</h3>
                            <p className="text-sm text-gray-500 mt-1">상품의 기본 정보와 가격을 입력해주세요.</p>
                        </div>

                        <form onSubmit={handleAddItem} className="p-6 space-y-5">
                            <Input
                                label="상품명"
                                value={newItem.name}
                                onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                                placeholder="예: 코카콜라 355ml"
                                required
                            />

                            <Input
                                label="제조사/회사"
                                value={newItem.company}
                                onChange={e => setNewItem({ ...newItem, company: e.target.value })}
                                placeholder="예: Coca-Cola Company"
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">대분류</label>
                                    <select
                                        className="w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm h-10 px-3 border transition-colors"
                                        value={selectedLargeCategory}
                                        onChange={(e) => {
                                            setSelectedLargeCategory(e.target.value);
                                            setNewItem(prev => ({ ...prev, category_id: '' }));
                                        }}
                                        required
                                    >
                                        <option value="">선택하세요</option>
                                        {Object.keys(hierarchicalCategories).map(large => (
                                            <option key={large} value={large}>{large}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">중분류</label>
                                    <select
                                        className="w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm h-10 px-3 border transition-colors disabled:bg-gray-100"
                                        value={newItem.category_id}
                                        onChange={(e) => setNewItem({ ...newItem, category_id: e.target.value })}
                                        disabled={!selectedLargeCategory}
                                        required
                                    >
                                        <option value="">선택하세요</option>
                                        {selectedLargeCategory && hierarchicalCategories[selectedLargeCategory]?.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.medium_category_name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="relative">
                                    <Input
                                        label="판매가 ($)"
                                        type="number"
                                        step="0.01"
                                        value={newItem.selling_price}
                                        onChange={e => setNewItem({ ...newItem, selling_price: e.target.value })}
                                        className="pl-7"
                                        placeholder="0.00"
                                    />
                                    <DollarSign size={14} className="absolute left-3 top-[34px] text-gray-400" />
                                </div>
                                <div className="relative">
                                    <Input
                                        label="원가 ($)"
                                        type="number"
                                        step="0.01"
                                        value={newItem.avg_purchase_price}
                                        onChange={e => setNewItem({ ...newItem, avg_purchase_price: e.target.value })}
                                        className="pl-7"
                                        placeholder="0.00"
                                    />
                                    <DollarSign size={14} className="absolute left-3 top-[34px] text-gray-400" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">공급처 (Suppliers)</label>
                                <div className="border border-gray-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-gray-50 space-y-2">
                                    {suppliers.length > 0 ? suppliers.map(s => (
                                        <label key={s.id} className="flex items-center p-2 rounded hover:bg-white transition-colors cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedSupplierIds.includes(s.id)}
                                                onChange={() => handleSupplierCheckboxChange(s.id)}
                                                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                                            />
                                            <span className="ml-2.5 text-sm text-gray-700">{s.name}</span>
                                        </label>
                                    )) : <p className="text-sm text-gray-400 text-center py-2">등록된 공급처가 없습니다.</p>}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                                    취소
                                </Button>
                                <Button type="submit">
                                    {editingItem ? '변경사항 저장' : '상품 등록'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Items;
