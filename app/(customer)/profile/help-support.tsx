import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import { Colors, Layout, Fonts } from '../../../constants';

interface FAQItem {
  id: number;
  question: string;
  answer: string;
  category: string;
}

const faqData: FAQItem[] = [
  {
    id: 1,
    question: 'How do I place an order?',
    answer: 'Browse our menu, add items to your cart, and proceed to checkout. You can pay with cash on delivery or online payment methods.',
    category: 'Ordering'
  },
  {
    id: 2,
    question: 'How long does delivery take?',
    answer: 'Delivery typically takes 30-45 minutes depending on your location and order volume. You can track your order in real-time.',
    category: 'Delivery'
  },
  {
    id: 3,
    question: 'Can I cancel my order?',
    answer: 'You can cancel your order within 5 minutes of placing it. After that, please contact our support team.',
    category: 'Ordering'
  },
  {
    id: 4,
    question: 'What payment methods do you accept?',
    answer: 'We accept cash on delivery, GCash, and other online payment methods. All payments are secure and encrypted.',
    category: 'Payment'
  },
  {
    id: 5,
    question: 'How do I track my order?',
    answer: 'Go to your profile and tap "Track Orders" to see all your orders and their current status.',
    category: 'Delivery'
  },
  {
    id: 6,
    question: 'What if my food arrives cold or incorrect?',
    answer: 'Contact us immediately and we\'ll make it right. We guarantee your satisfaction with every order.',
    category: 'Issues'
  }
];

export default function HelpSupportScreen() {
  const router = useRouter();
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Ordering', 'Delivery', 'Payment', 'Issues'];

  const filteredFAQs = selectedCategory === 'All' 
    ? faqData 
    : faqData.filter(faq => faq.category === selectedCategory);

  const handleContactSupport = () => {
    Alert.alert(
      'Contact Support',
      'Choose how you\'d like to contact us',
      [
        { text: 'Call Us', onPress: () => Linking.openURL('tel:+639955320823') },
        { text: 'Email Us', onPress: () => Linking.openURL('mailto:support@kitchenone.com') },
        { text: 'Live Chat', onPress: () => Alert.alert('Live Chat', 'Live chat feature coming soon!') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleReportIssue = () => {
    Alert.alert(
      'Report Issue',
      'What type of issue are you experiencing?',
      [
        { text: 'Order Problem', onPress: () => Alert.alert('Order Problem', 'Please contact us with your order number.') },
        { text: 'App Problem', onPress: () => Alert.alert('App Problem', 'Please describe the issue you\'re experiencing.') },
        { text: 'Payment Issue', onPress: () => Alert.alert('Payment Issue', 'Please contact us with your payment details.') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const renderFAQItem = (faq: FAQItem) => (
    <Card key={faq.id} style={styles.faqItem}>
      <TouchableOpacity
        style={styles.faqHeader}
        onPress={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
      >
        <Text style={styles.faqQuestion}>{faq.question}</Text>
        <Ionicons 
          name={expandedFAQ === faq.id ? 'chevron-up' : 'chevron-down'} 
          size={20} 
          color={Colors.textSecondary} 
        />
      </TouchableOpacity>
      {expandedFAQ === faq.id && (
        <Text style={styles.faqAnswer}>{faq.answer}</Text>
      )}
    </Card>
  );

  const renderContactOption = (icon: string, title: string, subtitle: string, onPress: () => void) => (
    <TouchableOpacity style={styles.contactOption} onPress={onPress}>
      <View style={styles.contactIcon}>
        <Ionicons name={icon as any} size={24} color={Colors.primary} />
      </View>
      <View style={styles.contactText}>
        <Text style={styles.contactTitle}>{title}</Text>
        <Text style={styles.contactSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Help & Support</Text>
          <Text style={styles.subtitle}>We're here to help you</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Quick Actions */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          {renderContactOption(
            'call',
            'Contact Support',
            'Get help from our team',
            handleContactSupport
          )}
          {renderContactOption(
            'warning',
            'Report an Issue',
            'Tell us about a problem',
            handleReportIssue
          )}
          {renderContactOption(
            'document-text',
            'Order History',
            'View your past orders',
            () => router.push('/(customer)/orders')
          )}
        </Card>

        {/* FAQ Categories */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {categories.map(category => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category && styles.categoryButtonActive
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[
                  styles.categoryText,
                  selectedCategory === category && styles.categoryTextActive
                ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Card>

        {/* FAQ List */}
        <View style={styles.faqContainer}>
          {filteredFAQs.map(renderFAQItem)}
        </View>

        {/* Contact Information */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <View style={styles.contactInfo}>
            <View style={styles.contactItem}>
              <Ionicons name="call" size={20} color={Colors.primary} />
              <Text style={styles.contactLabel}>Phone:</Text>
              <Text style={styles.contactValue}>+63 995 532 0823</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="mail" size={20} color={Colors.primary} />
              <Text style={styles.contactLabel}>Email:</Text>
              <Text style={styles.contactValue}>support@kitchenone.com</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="time" size={20} color={Colors.primary} />
              <Text style={styles.contactLabel}>Hours:</Text>
              <Text style={styles.contactValue}>8:00 AM - 10:00 PM</Text>
            </View>
          </View>
        </Card>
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
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.medium,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  content: {
    flex: 1,
  },
  section: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  contactOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.medium,
  },
  contactText: {
    flex: 1,
  },
  contactTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  contactSubtitle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  categoryScroll: {
    marginBottom: Layout.spacing.medium,
  },
  categoryButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginRight: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: Colors.white,
  },
  faqContainer: {
    paddingHorizontal: Layout.screenPadding,
  },
  faqItem: {
    marginBottom: Layout.spacing.small,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
  },
  faqQuestion: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    flex: 1,
    marginRight: Layout.spacing.medium,
  },
  faqAnswer: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    lineHeight: 20,
    paddingBottom: Layout.spacing.medium,
  },
  contactInfo: {
    gap: Layout.spacing.medium,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginLeft: Layout.spacing.small,
    marginRight: Layout.spacing.small,
  },
  contactValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
}); 