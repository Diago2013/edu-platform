import React, { useState } from 'react';
import { Modal, Button, Space, Typography, message, Spin } from 'antd';
import { CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import { orderApi, type Order } from '@/api/orders';
import { courseApi } from '@/api/courses';

const { Text, Title } = Typography;

interface PayOrderModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

const PayOrderModal: React.FC<PayOrderModalProps> = ({ open, order, onClose, onSuccess }) => {
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  const handlePay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      await orderApi.pay(order.id);
      setPaid(true);
      message.success('支付成功！');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '支付失败');
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal
      title="确认订单"
      open={open}
      onCancel={onClose}
      footer={null}
      width={420}
      centered
    >
      {paid ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <CheckCircleOutlined style={{ fontSize: 48, color: '#52c41a' }} />
          <Title level={4} style={{ marginTop: 16 }}>支付成功</Title>
          <Text type="secondary">正在为您完成报名，即将跳转...</Text>
        </div>
      ) : (
        <div>
          <div style={{
            background: '#fafafa',
            borderRadius: 8,
            padding: 16,
            marginBottom: 24,
          }}>
            <div style={{ marginBottom: 8 }}>
              <Text type="secondary">课程</Text>
              <div style={{ fontWeight: 500 }}>{order?.course_title || '未知课程'}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary">订单金额</Text>
              <span style={{ color: '#f5222d', fontSize: 24, fontWeight: 'bold' }}>
                ¥{order?.amount.toFixed(2)}
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                订单号：{order?.id}
              </Text>
            </div>
          </div>

          <div style={{
            background: '#fff7e6',
            borderRadius: 8,
            padding: 12,
            marginBottom: 24,
          }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              💡 当前为模拟支付模式，点击下方按钮将直接完成支付。
              <br />
              后续接入微信/支付宝后，将跳转到第三方支付页面。
            </Text>
          </div>

          <Space style={{ width: '100%', justifyContent: 'center' }}>
            <Button onClick={onClose}>取消</Button>
            <Button
              type="primary"
              size="large"
              loading={paying}
              onClick={handlePay}
              style={{ minWidth: 160 }}
            >
              {paying ? '支付中...' : `确认支付 ¥${order?.amount.toFixed(2)}`}
            </Button>
          </Space>
        </div>
      )}
    </Modal>
  );
};

export default PayOrderModal;
