import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Card from '../../components/common/Card';
import { Colors, Layout, Fonts } from '../../constants';

export default function DeliveryTermsPrivacyScreen() {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>('terms');

  const renderSection = (title: string, content: string[]) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {content.map((paragraph, index) => (
        <Text key={index} style={styles.paragraph}>
          {paragraph}
        </Text>
      ))}
    </View>
  );

  const termsContent = [
    {
      title: '1. Delivery Partner Agreement',
      content: [
        'By using KitchenOne as a delivery partner, you agree to provide reliable, professional delivery services to our customers. You must maintain a valid driver\'s license and appropriate vehicle insurance.',
        'You are responsible for ensuring your vehicle is in good working condition and meets all local safety requirements. Regular maintenance and safety checks are your responsibility.'
      ]
    },
    {
      title: '2. Order Acceptance and Delivery',
      content: [
        'You may accept or decline delivery requests based on your availability and location. Once accepted, you are committed to completing the delivery in a timely manner.',
        'Orders must be delivered within the estimated time frame. If you encounter delays, you must communicate with the customer and update the order status accordingly.',
        'You must verify the customer\'s identity and collect payment if required before completing the delivery.'
      ]
    },
    {
      title: '3. Customer Service Standards',
      content: [
        'Maintain professional behavior and appearance at all times. Treat customers with respect and courtesy.',
        'Handle food items carefully to maintain quality and temperature. Use appropriate delivery bags and containers.',
        'Communicate clearly with customers regarding delivery status, delays, or issues.'
      ]
    },
    {
      title: '4. Safety and Compliance',
      content: [
        'Follow all traffic laws and safety regulations. Your safety and the safety of others is our top priority.',
        'Do not use your phone while driving. Pull over safely if you need to check the app or make calls.',
        'Report any accidents, incidents, or safety concerns immediately to KitchenOne support.'
      ]
    },
    {
      title: '5. Earnings and Payments',
      content: [
        'Earnings are calculated based on delivery distance, time, and any applicable bonuses or incentives.',
        'Payments are processed weekly. You must provide accurate banking information for direct deposits.',
        'KitchenOne reserves the right to adjust earnings calculations based on service quality and customer feedback.'
      ]
    },
    {
      title: '6. Termination',
      content: [
        'Either party may terminate this agreement with written notice. KitchenOne may terminate immediately for violations of these terms.',
        'Upon termination, you must return any KitchenOne equipment or materials in your possession.',
        'You remain responsible for completing any accepted deliveries at the time of termination.'
      ]
    }
  ];

  const privacyContent = [
    {
      title: '1. Information We Collect',
      content: [
        'Personal Information: Name, phone number, email address, driver\'s license information, and vehicle details.',
        'Location Data: Real-time location tracking during active deliveries to provide accurate delivery updates.',
        'Delivery Data: Order details, delivery routes, customer interactions, and performance metrics.',
        'Device Information: Device type, operating system, app usage data, and crash reports.'
      ]
    },
    {
      title: '2. How We Use Your Information',
      content: [
        'Service Delivery: To assign deliveries, calculate earnings, and provide customer support.',
        'Safety and Security: To verify your identity, ensure compliance with safety standards, and investigate incidents.',
        'Performance Optimization: To improve delivery efficiency, route optimization, and service quality.',
        'Communication: To send important updates, earnings notifications, and service announcements.'
      ]
    },
    {
      title: '3. Information Sharing',
      content: [
        'Customers: Limited order information (name, vehicle description) for delivery identification.',
        'Service Providers: Payment processors, mapping services, and technical support partners.',
        'Legal Requirements: When required by law or to protect safety and security.',
        'Business Partners: Aggregated, anonymized data for service improvement.'
      ]
    },
    {
      title: '4. Data Security',
      content: [
        'We implement industry-standard security measures to protect your personal information.',
        'Location data is encrypted and only shared when necessary for service delivery.',
        'Access to your information is limited to authorized personnel and service providers.',
        'We regularly review and update our security practices to maintain data protection.'
      ]
    },
    {
      title: '5. Your Rights and Choices',
      content: [
        'Access: You can view and update your personal information through the app or by contacting support.',
        'Location Services: You can disable location tracking when not actively delivering, though this may affect service quality.',
        'Communication Preferences: You can opt out of non-essential communications while maintaining important service updates.',
        'Data Deletion: You may request deletion of your account and associated data, subject to legal retention requirements.'
      ]
    },
    {
      title: '6. Data Retention',
      content: [
        'Active Account: We retain your information while your account is active and for a reasonable period after.',
        'Legal Requirements: Some information may be retained longer to comply with legal obligations.',
        'Service History: Delivery history and earnings data are retained for tax and business purposes.',
        'Anonymized Data: Aggregated, anonymized data may be retained indefinitely for service improvement.'
      ]
    }
  ];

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
          <Text style={styles.title}>Terms & Privacy</Text>
          <Text style={styles.subtitle}>Legal information for delivery partners</Text>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'terms' && styles.activeTab]}
          onPress={() => setActiveTab('terms')}
        >
          <Ionicons 
            name="document-text" 
            size={20} 
            color={activeTab === 'terms' ? Colors.white : Colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'terms' && styles.activeTabText]}>
            Terms of Service
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'privacy' && styles.activeTab]}
          onPress={() => setActiveTab('privacy')}
        >
          <Ionicons 
            name="shield-checkmark" 
            size={20} 
            color={activeTab === 'privacy' ? Colors.white : Colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'privacy' && styles.activeTabText]}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'terms' ? (
          <View>
            <Card style={styles.section}>
              <Text style={styles.introText}>
                These Terms of Service govern your relationship with KitchenOne as a delivery partner. 
                By using our platform, you agree to these terms and our delivery standards.
              </Text>
            </Card>
            
            {termsContent.map((section, index) => (
              <Card key={index} style={styles.section}>
                {renderSection(section.title, section.content)}
              </Card>
            ))}
          </View>
        ) : (
          <View>
            <Card style={styles.section}>
              <Text style={styles.introText}>
                This Privacy Policy explains how KitchenOne collects, uses, and protects your personal information 
                as a delivery partner. We are committed to protecting your privacy and being transparent about our data practices.
              </Text>
            </Card>
            
            {privacyContent.map((section, index) => (
              <Card key={index} style={styles.section}>
                {renderSection(section.title, section.content)}
              </Card>
            ))}
          </View>
        )}

        {/* Contact Information */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Us</Text>
          <Text style={styles.paragraph}>
            If you have questions about these Terms of Service or Privacy Policy, please contact us:
          </Text>
          <View style={styles.contactInfo}>
            <View style={styles.contactItem}>
              <Ionicons name="mail" size={16} color={Colors.primary} />
              <Text style={styles.contactText}>legal@kitchenone.com</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="call" size={16} color={Colors.primary} />
              <Text style={styles.contactText}>+63 995 532 0823</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="location" size={16} color={Colors.primary} />
              <Text style={styles.contactText}>KitchenOne HQ, Manila, Philippines</Text>
            </View>
          </View>
        </Card>

        {/* Last Updated */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Last updated: December 2024
          </Text>
        </View>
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
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Layout.spacing.medium,
    marginHorizontal: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeTab: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginLeft: Layout.spacing.xs,
  },
  activeTabText: {
    color: Colors.white,
  },
  content: {
    flex: 1,
  },
  section: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  introText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  paragraph: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: Layout.spacing.medium,
  },
  contactInfo: {
    gap: Layout.spacing.small,
    marginTop: Layout.spacing.medium,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginLeft: Layout.spacing.small,
  },
  footer: {
    padding: Layout.screenPadding,
    alignItems: 'center',
  },
  footerText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
}); 