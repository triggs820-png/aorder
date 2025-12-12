import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import OrderList from './pages/OrderList';
import OrderDetail from './pages/OrderDetail';
import NewOrder from './pages/NewOrder';
import Items from './pages/Items';

// Placeholder components for now
const Placeholder = ({ title }) => <div className="p-4"><h2 className="text-xl font-bold">{title}</h2><p>Coming soon...</p></div>;

function App() {
    return (
        <Router>
            <Layout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/orders" element={<OrderList />} />
                    <Route path="/orders/:orderId" element={<OrderDetail />} />
                    <Route path="/new-order" element={<NewOrder />} />
                    <Route path="/items" element={<Items />} />
                </Routes>
            </Layout>
        </Router>
    );
}

export default App;
