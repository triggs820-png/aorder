import React from 'react';
import { Plus, AlertTriangle } from 'lucide-react';

const Inventory = () => {
    const products = [
        { id: 1, name: 'Coca Cola Zero', category: 'Beverages', stock: 12, status: 'Low Stock', price: '$2.50' },
        { id: 2, name: 'Lays Classic', category: 'Snacks', stock: 45, status: 'In Stock', price: '$1.99' },
        { id: 3, name: 'Red Bull Energy', category: 'Beverages', stock: 8, status: 'Critical', price: '$3.00' },
        { id: 4, name: 'Snickers Bar', category: 'Snacks', stock: 120, status: 'In Stock', price: '$1.50' },
        { id: 5, name: 'Water 500ml', category: 'Beverages', stock: 200, status: 'In Stock', price: '$1.00' },
        { id: 6, name: 'Sandwich Ham & Cheese', category: 'Fresh Food', stock: 5, status: 'Critical', price: '$4.50' },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Inventory</h2>
                <button className="btn-primary flex items-center gap-2">
                    <Plus size={20} />
                    <span>Add Product</span>
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                    <div key={product.id} className="glass-card p-5 flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <span className="text-xs text-indigo-400 font-medium uppercase tracking-wider">{product.category}</span>
                                <h3 className="text-lg font-bold text-white mt-1">{product.name}</h3>
                            </div>
                            <span className="text-lg font-semibold text-white">{product.price}</span>
                        </div>

                        <div className="mt-auto">
                            <div className="flex justify-between items-center mb-2 text-sm">
                                <span className="text-gray-400">Stock Level</span>
                                <span className={`font-medium ${product.stock < 10 ? 'text-red-400' : product.stock < 20 ? 'text-yellow-400' : 'text-green-400'
                                    }`}>
                                    {product.stock} units
                                </span>
                            </div>
                            <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${product.stock < 10 ? 'bg-red-500' : product.stock < 20 ? 'bg-yellow-500' : 'bg-green-500'
                                        }`}
                                    style={{ width: `${Math.min(product.stock, 100)}%` }}
                                />
                            </div>
                            {product.stock < 20 && (
                                <div className="mt-4 flex items-center gap-2 text-xs text-yellow-400 bg-yellow-500/10 p-2 rounded-lg border border-yellow-500/20">
                                    <AlertTriangle size={14} />
                                    <span>Restock recommended</span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Inventory;
