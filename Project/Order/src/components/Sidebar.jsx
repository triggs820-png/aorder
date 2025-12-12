import React from 'react';
import { LayoutDashboard, ShoppingBag, Package, Settings, LogOut } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab }) => {
    const menuItems = [
        { id: 'dashboard', icon: LayoutDashboard, label: '대시보드' },
        { id: 'orders', icon: ShoppingBag, label: '오더 관리' },
        { id: 'inventory', icon: Package, label: '재고 관리' },
    ];

    return (
        <aside className="w-64 h-screen fixed left-0 top-0 glass-panel flex flex-col border-r border-white/10 z-50">
            <div className="p-6">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-pink-500 bg-clip-text text-transparent">
                    편의점
                </h1>
                <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">오더 관리 시스템</p>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-2">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive
                                ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.3)]'
                                : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                }`}
                        >
                            <Icon size={20} className={isActive ? 'text-indigo-400' : 'text-gray-500 group-hover:text-white'} />
                            <span className="font-medium">{item.label}</span>
                            {isActive && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-white/5">
                <button className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors">
                    <Settings size={20} />
                    <span className="font-medium">설정</span>
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors mt-1">
                    <LogOut size={20} />
                    <span className="font-medium">로그아웃</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
