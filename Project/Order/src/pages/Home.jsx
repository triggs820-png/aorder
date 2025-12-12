import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../services/db';
import Card from '../components/Card';
import Button from '../components/Button';
import { AlertCircle, Plus, List } from 'lucide-react';

const Home = () => {
    const [stats, setStats] = useState({
        urgentOrders: 0,
        totalOrders: 0,
        activeItems: 0
    });

    useEffect(() => {
        const orders = db.getOrders();
        const items = db.getItems();

        const urgent = orders.filter(o => o.status !== 'Completed').length;

        setStats({
            urgentOrders: urgent,
            totalOrders: orders.length,
            activeItems: items.length
        });
    }, []);

    return (
        <div className="space-y-6">
            <section>
                <h2 className="text-xl font-bold text-gray-900 mb-4">대시보드</h2>
                <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-blue-50 border-blue-100">
                        <div className="text-blue-600 mb-1">
                            <AlertCircle size={24} />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{stats.urgentOrders}</div>
                        <div className="text-sm text-gray-600">대기 중인 오더</div>
                    </Card>
                    <Card className="bg-green-50 border-green-100">
                        <div className="text-green-600 mb-1">
                            <List size={24} />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{stats.totalOrders}</div>
                        <div className="text-sm text-gray-600">총 오더</div>
                    </Card>
                </div>
            </section>

            <section>
                <h2 className="text-lg font-semibold text-gray-900 mb-3">빠른 실행</h2>
                <div className="space-y-3">
                    <Link to="/new-order">
                        <Button className="w-full justify-between" variant="primary">
                            <span className="flex items-center"><Plus size={20} className="mr-2" /> 신규 오더</span>
                            <span>&rarr;</span>
                        </Button>
                    </Link>
                    <Link to="/items">
                        <Button className="w-full justify-between" variant="secondary">
                            <span className="flex items-center"><List size={20} className="mr-2" /> 상품 관리</span>
                            <span>&rarr;</span>
                        </Button>
                    </Link>
                </div>
            </section>

            {stats.urgentOrders > 0 && (
                <section>
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start">
                        <AlertCircle className="text-amber-500 mt-0.5 mr-3 flex-shrink-0" size={20} />
                        <div>
                            <h3 className="text-sm font-medium text-amber-800">조치 필요</h3>
                            <p className="text-sm text-amber-700 mt-1">{stats.urgentOrders}건의 오더가 입고 대기 중입니다. 오더 탭을 확인해주세요.</p>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
};

export default Home;
