import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, PlusCircle } from 'lucide-react';
import clsx from 'clsx';

const Layout = ({ children }) => {
    const location = useLocation();

    const navItems = [
        { path: '/', label: '홈', icon: LayoutDashboard },
        { path: '/orders', label: '오더', icon: ShoppingCart },
        { path: '/items', label: '상품', icon: Package },
        { path: '/new-order', label: '신규 오더', icon: PlusCircle },
    ];

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <header className="bg-white shadow-sm sticky top-0 z-10">
                <div className="max-w-md mx-auto px-4 py-3 flex justify-between items-center">
                    <h1 className="text-lg font-bold text-gray-900">매장 관리</h1>
                    <div className="text-sm text-gray-500">다운타운 마트</div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6">
                {children}
            </main>

            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe">
                <div className="max-w-md mx-auto flex justify-around">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={clsx(
                                    "flex flex-col items-center py-3 px-2 w-full transition-colors",
                                    isActive ? "text-primary-600" : "text-gray-400 hover:text-gray-600"
                                )}
                            >
                                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
};

export default Layout;
