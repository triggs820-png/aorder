import React, { useState } from 'react';
import { Search, Filter, MoreVertical, CheckCircle, Clock, AlertCircle } from 'lucide-react';

const OrderList = () => {
    const [orders, setOrders] = useState([
        { id: '#ORD-7829', customer: 'Alex Morgan', items: 4, total: '$42.50', status: 'pending', date: '2 mins ago' },
        { id: '#ORD-7828', customer: 'Sarah Connor', items: 2, total: '$15.00', status: 'processing', date: '15 mins ago' },
        { id: '#ORD-7827', customer: 'John Doe', items: 8, total: '$124.00', status: 'completed', date: '1 hour ago' },
        { id: '#ORD-7826', customer: 'Jane Smith', items: 1, total: '$8.50', status: 'completed', date: '2 hours ago' },
        { id: '#ORD-7825', customer: 'Mike Ross', items: 3, total: '$32.00', status: 'pending', date: '3 hours ago' },
        { id: '#ORD-7824', customer: 'Rachel Green', items: 5, total: '$55.00', status: 'processing', date: '4 hours ago' },
    ]);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending': return <span className="badge badge-pending">Pending</span>;
            case 'processing': return <span className="badge badge-processing">Processing</span>;
            case 'completed': return <span className="badge badge-completed">Completed</span>;
            default: return null;
        }
    };

    const handleStatusChange = (id) => {
        setOrders(orders.map(order => {
            if (order.id === id) {
                const nextStatus = order.status === 'pending' ? 'processing' : order.status === 'processing' ? 'completed' : 'completed';
                return { ...order, status: nextStatus };
            }
            return order;
        }));
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                    <input
                        type="text"
                        placeholder="Search orders..."
                        className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-white focus:outline-none focus:border-indigo-500/50 w-64 transition-colors"
                    />
                </div>
                <button className="btn-secondary flex items-center gap-2">
                    <Filter size={18} />
                    <span>Filter</span>
                </button>
            </div>

            <div className="glass-card overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-white/5 text-gray-400 text-sm">
                            <th className="p-4 font-medium">Order ID</th>
                            <th className="p-4 font-medium">Customer</th>
                            <th className="p-4 font-medium">Items</th>
                            <th className="p-4 font-medium">Total</th>
                            <th className="p-4 font-medium">Status</th>
                            <th className="p-4 font-medium">Date</th>
                            <th className="p-4 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm">
                        {orders.map((order) => (
                            <tr key={order.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                                <td className="p-4 font-medium text-white">{order.id}</td>
                                <td className="p-4 text-gray-300">{order.customer}</td>
                                <td className="p-4 text-gray-300">{order.items} items</td>
                                <td className="p-4 font-medium text-white">{order.total}</td>
                                <td className="p-4">{getStatusBadge(order.status)}</td>
                                <td className="p-4 text-gray-400">{order.date}</td>
                                <td className="p-4">
                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {order.status !== 'completed' && (
                                            <button
                                                onClick={() => handleStatusChange(order.id)}
                                                className="p-2 hover:bg-indigo-500/20 text-indigo-400 rounded-lg transition-colors"
                                                title="Advance Status"
                                            >
                                                <CheckCircle size={18} />
                                            </button>
                                        )}
                                        <button className="p-2 hover:bg-white/10 text-gray-400 rounded-lg transition-colors">
                                            <MoreVertical size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default OrderList;
