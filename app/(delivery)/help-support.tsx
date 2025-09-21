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
import { router } from 'expo-router';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Colors, Layout, Fonts } from '../../constants';

interface FAQItem {
  id: number;
  question: string;
  answer: string;
  category: string;
}

const faqData: FAQItem[] = [
  {
    id: 1,
    question: 'How do I accept a delivery order?',
    answer: 'When a new order is available, you\'ll receive a notification. Tap "Accept Delivery" to take the order. Make sure you\'re in the delivery area.',
    category: 'Orders'
  },
  {
    id: 2,
    question: 'How do I complete a delivery?',
    answer: 'After delivering the order to the customer, tap "Complete Delivery" in the order details. This will mark the order as delivered and update your earnings.',
    category: 'Delivery'
  },
  {
    id: 3,
    question: 'What if I can\'t find the customer\'s address?',
    answer: 'Contact the customer using the phone number provided in the order details. If you still can\'t locate them, contact support for assistance.',
    category: 'Delivery'
  },
  {
    id: 4,
    question: 'How do I track my earnings?',
    answer: 'Go to your profile to view your delivery statistics and earnings. Earnings are calculated based on completed deliveries and distance traveled.',
    category: 'Earnings'
  },
  {
    id: 5,
    question: 'What if a customer is not available?',
    answer: 'Try calling the customer first. If they don\'t respond, wait for 5 minutes then contact support. Do not leave the order unattended.',
    category: 'Delivery'
  },
  {
    id: 6,
    question: 'How do I report an issue with an order?',
    answer: 'Use the "Report Issue" option in the order details or contact support directly. Include the order number and describe the problem clearly.',
    category: 'Issues'
  },
  {
    id: 7,
    question: 'What payment methods do customers use?',
    answer: 'Customers can pay with cash on delivery, GCash, or other online payment methods. Always verify payment before completing delivery.',
    category: 'Payment'
  },
  {
    id: 8,
    question: 'How do I update my availability status?',
    answer: 'Your status is automatically set to "Available for Delivery" when you\'re online. You can go offline by signing out of the app.',
    category: 'Account'
  }
];

export default function DeliveryHelpSupportScreen() {
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Orders', 'Delivery', 'Earnings', 'Payment', 'Issues', 'Account'];

  const filteredFAQs = selectedCategory === 'All' 
    ? faqData 
    : faqData.filter(faq => faq.category === selectedCategory);

  const handleContactSupport = () => {
    Alert.alert(
      'Contact Support',
      'Choose how you\'d like to contact us',
      [
        { text: 'Call Us', onPress: () => Linking.openURL('tel:+639955320823') },
        { text: 'Email Us', onPress: () => Linking.openURL('mailto:delivery@kitchenone.com') },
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
        { text: 'Delivery Problem', onPress: () => Alert.alert('Delivery Problem', 'Please contact us with your order number and details.') },
        { text: 'App Problem', onPress: () => Alert.alert('App Problem', 'Please describe the issue you\'re experiencing.') },
        { text: 'Payment Issue', onPress: () => Alert.alert('Payment Issue', 'Please contact us with your payment details.') },
        { text: 'Customer Issue', onPress: () => Alert.alert('Customer Issue', 'Please describe the customer-related issue.') },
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
            'bicycle',
            'Delivery Guide',
            'Learn delivery best practices',
            () => Alert.alert('Delivery Guide', 'Delivery guide coming soon!')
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
              <Text style={styles.contactValue}>delivery@kitchenone.com</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="time" size={20} color={Colors.primary} />
              <Text style={styles.contactLabel}>Hours:</Text>
              <Text style={styles.contactValue}>6:00 AM - 12:00 AM</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="location" size={20} color={Colors.primary} />
              <Text style={styles.contactLabel}>Office:</Text>
              <Text style={styles.contactValue}>KitchenOne HQ, Manila</Text>
            </View>
          </View>
        </Card>

        {/* Emergency Contact */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Contact</Text>
          <View style={styles.emergencyInfo}>
            <View style={styles.emergencyItem}>
              <Ionicons name="warning" size={20} color={Colors.error} />
              <Text style={styles.emergencyLabel}>Emergency:</Text>
              <Text style={styles.emergencyValue}>+63 995 532 0824</Text>
            </View>
            <Text style={styles.emergencyNote}>
              Use this number for urgent delivery issues, safety concerns, or accidents.
            </Text>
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
  emergencyInfo: {
    gap: Layout.spacing.small,
  },
  emergencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emergencyLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginLeft: Layout.spacing.small,
    marginRight: Layout.spacing.small,
  },
  emergencyValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.error,
    fontWeight: '600',
  },
  emergencyNote: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: Layout.spacing.small,
  },
}); 