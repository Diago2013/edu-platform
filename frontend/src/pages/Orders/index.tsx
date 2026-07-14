import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Table, Tag, Button, Space, Typography, message, Modal, Spin } from 'antd';
import { ShoppingOutlined, EyeOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { orderApi, type Order } from '@/api/orders';
import { useAuthStore } from '@/stores/authStore';

const { Title } = Typography;

const statusMap: Record<string, { color: string; label: string }> = {
  pending: { color: 'orange', label: '待支付' },
  paid: { color: 'green', label: '已支付' },
  cancelled: { color: 'default', label: '已取消' },
  refunded: { color: 'red', label: '已退款' },
};

const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [payLoading, setPayLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [isLoggedIn]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderApi.list({ page_size: 50 });
      setOrders(res.data);
    } catch (err: any) {
      message.error('获取订单列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (order: Order) => {
    setPayLoading(order.id);
    try {
      const res = await orderApi.pay(order.id);
      message.success('支付成功！');
      fetchOrders();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '支付失败');
    } finally {
      setPayLoading(null);
    }
  };

  const handleCancel = async (order: Order) => {
    Modal.confirm({
      title: '确认取消',
      content: '确定要取消该订单吗？',
      onOk: async () => {
        try {
          await orderApi.cancel(order.id);
          message.success('订单已取消');
          fetchOrders();
        } catch (err: any) {
          message.error(err.response?.data?.detail || '取消失败');
        }
      },
    });
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'id',
      key: 'id',
      width: 200,
      render: (id: string) => <span style={{ fontSize: 12, color: '#999' }}>{id}</span>,
    },
    {
      title: '课程',
      dataIndex: 'course_title',
      key: 'course_title',
      ellipsis: true,
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => (
        <span style={{ color: '#f5222d', fontWeight: 'bold' }}>¥{amount.toFixed(2)}</span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const s = statusMap[status] || { color: 'default', label: status };
        return <Tag color={s.color}>{s.label}</Tag>;
      },
    },
    {
      title: '支付方式',
      dataIndex: 'payment_method',
      key: 'payment_method',
      render: (val: string) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => val ? new Date(val).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: Order) => (
        <Space>
          {record.status === 'pending' && (
            <>
              <Button
                type="primary"
                size="small"
                loading={payLoading === record.id}
                onClick={() => handlePay(record)}
              >
                去支付
              </Button>
              <Button
                size="small"
                icon={<CloseCircleOutlined />}
                onClick={() => handleCancel(record)}
              >
                取消
              </Button>
            </>
          )}
          {record.status === 'paid' && (
            <Button
              size="small"
              type="link"
              onClick={() => navigate(`/courses/${record.course_id}`)}
            >
              开始学习
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <Space style={{ marginBottom: 16 }}>
          <ShoppingOutlined style={{ fontSize: 24, color: '#1677ff' }} />
          <Title level={4} style={{ margin: 0 }}>我的订单</Title>
        </Space>
        <Table
          dataSource={orders}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无订单' }}
        />
      </Card>
    </div>
  );
};

export default OrdersPage;
