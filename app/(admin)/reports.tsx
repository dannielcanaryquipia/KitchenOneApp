import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../constants';
import { formatCurrency, formatDate } from '../../lib/utils';

interface OrderItemProduct {
  id: string;
  name: string;
}

interface OrderItem {
  id: string;
  quantity: number;
  product: OrderItemProduct | null;
}

interface ProductStats {
  name: string;
  total_sales: number;
  order_count: number;
}

interface ReportData {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  topProducts: Array<{
    name: string;
    total_sales: number;
    order_count: number;
  }>;
  recentOrders: Array<{
    id: string;
    total_amount: number;
    status: string;
    created_at: string;
    customer_name: string;
  }>;
  revenueByMonth: Array<{
    month: string;
    revenue: number;
    orders: number;
  }>;
}

export default function ReportsScreen() {
  const [reportData, setReportData] = useState<ReportData>({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    topProducts: [],
    recentOrders: [],
    revenueByMonth: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');

  const loadReportData = async () => {
    try {
      setLoading(true);

      // Get current date and calculate period start
      const now = new Date();
      let periodStart: Date;

      switch (selectedPeriod) {
        case 'week':
          periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          periodStart = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      // Load orders for the selected period
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          created_at,
          user:profiles!orders_user_id_fkey(
            full_name
          )
        `)
        .gte('created_at', periodStart.toISOString())
        .lte('created_at', now.toISOString())
        .order('created_at', { ascending: false });

      if (ordersError) {
        console.error('Error loading orders:', ordersError);
        return;
      }

      // Calculate basic metrics
      const totalRevenue = orders?.reduce((sum, order) => {
        const amount = typeof order.total_amount === 'number' ? order.total_amount : 0;
        return sum + amount;
      }, 0) || 0;
      
      const totalOrders = orders?.length || 0;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Get top products based on order_items
      const { data: topProductsData } = await supabase
        .from('order_items')
        .select(`
          quantity,
          product:products(id, name)
        `)
        .not('product_id', 'is', null) as { data: OrderItem[] | null };

      // Calculate product order counts and total sales
      const productStats = new Map<string, ProductStats>();
      
      topProductsData?.forEach((item: OrderItem) => {
        if (!item?.product) return;
        
        const productId = item.product.id;
        const quantity = item.quantity || 0;
        
        if (!productStats.has(productId)) {
          productStats.set(productId, {
            name: item.product.name,
            total_sales: 0,
            order_count: 0
          });
        }
        
        const product = productStats.get(productId);
        if (product) {
          product.order_count += 1;
          product.total_sales += quantity;
        }
      });

      // Convert map to array and sort by order count
      const topProducts = Array.from(productStats.values())
        .sort((a, b) => b.order_count - a.order_count)
        .slice(0, 5);

      // Calculate revenue by month
      const revenueByMonth = calculateRevenueByMonth(orders || []);

      setReportData({
        totalRevenue,
        totalOrders,
        averageOrderValue,
        topProducts,
        recentOrders: (orders as any[])?.slice(0, 5).map((order: any) => ({
          id: order.id,
          total_amount: order.total_amount,
          status: order.status,
          created_at: order.created_at,
          customer_name: order.user?.full_name || 'Unknown Customer',
        })) || [],
        revenueByMonth,
      });
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateRevenueByMonth = (orders: any[]) => {
    const monthlyData: { [key: string]: { revenue: number; orders: number } } = {};

    orders.forEach(order => {
      const date = new Date(order.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { revenue: 0, orders: 0 };
      }
      
      monthlyData[monthKey].revenue += order.total_amount || 0;
      monthlyData[monthKey].orders += 1;
    });

    return Object.entries(monthlyData).map(([month, data]: any[]) => ({
      month,
      revenue: data.revenue,
      orders: data.orders,
    }));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadReportData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadReportData();
  }, [selectedPeriod]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'Preparing':
        return Colors.primary;
      case 'Ready for Pickup':
        return Colors.info;
      case 'Out for Delivery':
        return Colors.info;
      case 'Delivered':
        return Colors.success;
      case 'Cancelled':
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading reports..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Reports & Analytics</Text>
          <Text style={styles.subtitle}>
            Business insights and performance metrics
          </Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
          <Ionicons name="refresh" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Period Selector */}
        <View style={styles.periodSelector}>
          <Text style={styles.periodLabel}>Time Period:</Text>
          <View style={styles.periodButtons}>
            {(['week', 'month', 'year'] as const).map((period) => (
              <TouchableOpacity
                key={period}
                style={[
                  styles.periodButton,
                  selectedPeriod === period && styles.periodButtonActive,
                ]}
                onPress={() => setSelectedPeriod(period)}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    selectedPeriod === period && styles.periodButtonTextActive,
                  ]}
                >
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Key Metrics */}
        <View style={styles.metricsContainer}>
          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Ionicons name="cash-outline" size={24} color={Colors.success} />
              <Text style={styles.metricLabel}>Total Revenue</Text>
            </View>
            <Text style={styles.metricValue}>{formatCurrency(reportData.totalRevenue)}</Text>
            <Text style={styles.metricSubtext}>This {selectedPeriod}</Text>
          </Card>

          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Ionicons name="receipt-outline" size={24} color={Colors.primary} />
              <Text style={styles.metricLabel}>Total Orders</Text>
            </View>
            <Text style={styles.metricValue}>{reportData.totalOrders}</Text>
            <Text style={styles.metricSubtext}>This {selectedPeriod}</Text>
          </Card>

          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Ionicons name="trending-up-outline" size={24} color={Colors.info} />
              <Text style={styles.metricLabel}>Average Order</Text>
            </View>
            <Text style={styles.metricValue}>{formatCurrency(reportData.averageOrderValue)}</Text>
            <Text style={styles.metricSubtext}>Per order</Text>
          </Card>
        </View>

        {/* Revenue Chart */}
        {reportData.revenueByMonth.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Revenue Trend</Text>
            <Card style={styles.chartCard}>
              {reportData.revenueByMonth.map((month, index) => (
                <View key={month.month} style={styles.chartRow}>
                  <Text style={styles.chartLabel}>{month.month}</Text>
                  <View style={styles.chartBar}>
                    <View 
                      style={[
                        styles.chartBarFill,
                        { 
                          width: `${Math.min((month.revenue / Math.max(...reportData.revenueByMonth.map(m => m.revenue))) * 100, 100)}%`,
                          backgroundColor: Colors.primary,
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.chartValue}>{formatCurrency(month.revenue)}</Text>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* Recent Orders */}
        {reportData.recentOrders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <View style={styles.ordersList}>
              {reportData.recentOrders.map((order) => (
                <Card key={order.id} style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
                    <Text style={[styles.orderStatus, { color: getStatusColor(order.status) }]}>
                      {order.status}
                    </Text>
                  </View>
                  <Text style={styles.orderCustomer}>{order.customer_name}</Text>
                  <Text style={styles.orderAmount}>{formatCurrency(order.total_amount)}</Text>
                  <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
                </Card>
              ))}
            </View>
          </View>
        )}

        {/* Top Products */}
        {reportData.topProducts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top Products</Text>
            <View style={styles.productsList}>
              {reportData.topProducts.map((product, index) => (
                <Card key={index} style={styles.productCard}>
                  <View style={styles.productRank}>
                    <Text style={styles.rankNumber}>{index + 1}</Text>
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productSales}>
                      {product.order_count} orders • {formatCurrency(product.total_sales)}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          </View>
        )}

        {/* Empty State */}
        {reportData.totalOrders === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No Data Available</Text>
            <Text style={styles.emptyText}>
              No orders found for the selected time period. Start taking orders to see analytics here.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.large,
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.xs,
  },
  refreshButton: {
    padding: Layout.spacing.small,
  },
  content: {
    flex: 1,
  },
  periodSelector: {
    padding: Layout.screenPadding,
    gap: Layout.spacing.medium,
  },
  periodLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
  },
  periodButtons: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
  },
  periodButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    borderWidth: 1,
    borderColor: Colors.textSecondary + '40',
    backgroundColor: Colors.surface,
  },
  periodButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  periodButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
  },
  periodButtonTextActive: {
    color: Colors.white,
    fontWeight: '500',
  },
  metricsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.large,
    gap: Layout.spacing.medium,
  },
  metricCard: {
    flex: 1,
    padding: Layout.spacing.medium,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  metricLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginLeft: Layout.spacing.small,
  },
  metricValue: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  metricSubtext: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
    paddingHorizontal: Layout.screenPadding,
  },
  chartCard: {
    marginHorizontal: Layout.screenPadding,
    padding: Layout.spacing.medium,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  chartLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    width: 60,
  },
  chartBar: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.textSecondary + '20',
    borderRadius: 4,
    marginHorizontal: Layout.spacing.small,
  },
  chartBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  chartValue: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
    width: 80,
    textAlign: 'right',
  },
  ordersList: {
    paddingHorizontal: Layout.screenPadding,
  },
  orderCard: {
    marginBottom: Layout.spacing.small,
    padding: Layout.spacing.medium,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.xs,
  },
  orderId: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
  },
  orderStatus: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  orderCustomer: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  orderAmount: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  orderDate: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
    marginTop: Layout.spacing.xs,
  },
  productsList: {
    paddingHorizontal: Layout.screenPadding,
  },
  productCard: {
    marginBottom: Layout.spacing.small,
    padding: Layout.spacing.medium,
    flexDirection: 'row',
    alignItems: 'center',
  },
  productRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Layout.spacing.medium,
  },
  rankNumber: {
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
    color: Colors.primary,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  productSales: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Layout.spacing.xl,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  emptyText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Layout.screenPadding,
  },
}); 