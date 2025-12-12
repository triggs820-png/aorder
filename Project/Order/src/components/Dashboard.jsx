import React from 'react';
import { TrendingUp, Users, DollarSign, ShoppingCart, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const StatCard = ({ title, value, change, isPositive, icon: Icon, color }) => (
    <div className="glass-card p-6 relative overflow-hidden group">
        <div className={`absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity ${color}`}>
            <Icon size={64} />
        </div>
        <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
                <div className={`p-2 rounded-lg ${color} bg-opacity-20 text-white`}>
                    <Icon size={20} />
                </div>
                <span className="text-gray-400 text-sm font-medium">{title}</span>
            </div>
            <div className="flex items-end justify-between">
                <h3 className="text-3xl font-bold text-white">{value}</h3>
                <div className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                    {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                    <span>{change}</span>
                </div>
            </div>
        </div>
    </div>
);

const Dashboard = () => {
    const stats = [
        { title: 'Total Revenue', value: '$12,450', change: '+12.5%', isPositive: true, icon: DollarSign, color: 'bg-indigo-500' },
        { title: 'Active Orders', value: '45', change: '+8.2%', isPositive: true, icon: ShoppingCart, color: 'bg-pink-500' },
        { title: 'New Customers', value: '128', change: '+3.1%', isPositive: true, icon: Users, color: 'bg-blue-500' },
        { title: 'Avg. Order Value', value: '$42.50', change: '-2.4%', isPositive: false, icon: TrendingUp, color: 'bg-purple-500' },
    ];

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                    <StatCard key={index} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 glass-card p-6">
                    <h3 className="text-lg font-semibold mb-6">Revenue Overview</h3>
                    <div className="h-64 flex items-end gap-4">
                        {[40, 65, 45, 80, 55, 90, 70, 85, 60, 75, 50, 95].map((height, i) => (
                            <div key={i} className="flex-1 flex flex-col justify-end group cursor-pointer">
                                <div
                                    className="w-full bg-gradient-to-t from-indigo-500/20 to-indigo-500/60 rounded-t-lg transition-all duration-300 group-hover:from-indigo-500/40 group-hover:to-indigo-500/80 relative"
                                    style={{ height: `${height}%` }}
                                >
                                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
                                        ${height * 100}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-between mt-4 text-xs text-gray-500">
                        <span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span>
                        <span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span>
                    </div>
                </div>

                <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold mb-6">Recent Activity</h3>
                    <div className="space-y-6">
                        {[
                            { text: 'New order #1234 received', time: '5 min ago', type: 'order' },
                            { text: 'Stock alert: Cola Zero', time: '15 min ago', type: 'alert' },
                            { text: 'Payment processed #1233', time: '1 hour ago', type: 'payment' },
                            { text: 'New customer registered', time: '2 hours ago', type: 'user' },
                        ].map((item, i) => (
                            <div key={i} className="flex items-start gap-4">
                                <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                                <div>
                                    <p className="text-sm text-gray-300">{item.text}</p>
                                    <p className="text-xs text-gray-500 mt-1">{item.time}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
