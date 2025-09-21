import { StyleSheet } from 'react-native';
import Colors from './Colors';
import Layout from './Layout';

export default StyleSheet.create({
  // Container Styles
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Layout.screenPadding,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  
  // Card Styles
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.cardPadding,
    marginVertical: Layout.spacing.small,
    ...Layout.shadow.medium,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.medium,
  },
  
  // Text Styles
  textPrimary: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: Layout.lineHeight.medium,
  },
  textSecondary: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    lineHeight: Layout.lineHeight.small,
  },
  textTertiary: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
    lineHeight: Layout.lineHeight.small,
  },
  heading: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  headingLarge: {
    fontSize: Layout.fontSize.xxxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.large,
  },
  headingMedium: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  headingSmall: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  
  // Button Styles
  button: {
    height: Layout.buttonHeight,
    borderRadius: Layout.borderRadius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Layout.spacing.large,
    marginVertical: Layout.spacing.small,
  },
  buttonPrimary: {
    backgroundColor: Colors.primary,
  },
  buttonSecondary: {
    backgroundColor: Colors.secondary,
  },
  buttonOutline: {
    backgroundColor: Colors.transparent,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  buttonText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.textInverse,
  },
  buttonTextOutline: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  
  // Input Styles
  input: {
    height: Layout.inputHeight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  inputFocused: {
    borderColor: Colors.primary,
  },
  inputError: {
    borderColor: Colors.error,
  },
  inputLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
    fontWeight: '500',
  },
  inputErrorText: {
    fontSize: Layout.fontSize.xs,
    color: Colors.error,
    marginTop: Layout.spacing.xs,
  },
  
  // Row and Column Styles
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowSpaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  column: {
    flexDirection: 'column',
  },
  
  // Spacing Styles
  marginTop: {
    marginTop: Layout.spacing.medium,
  },
  marginBottom: {
    marginBottom: Layout.spacing.medium,
  },
  marginLeft: {
    marginLeft: Layout.spacing.medium,
  },
  marginRight: {
    marginRight: Layout.spacing.medium,
  },
  padding: {
    padding: Layout.spacing.medium,
  },
  paddingHorizontal: {
    paddingHorizontal: Layout.spacing.medium,
  },
  paddingVertical: {
    paddingVertical: Layout.spacing.medium,
  },
  
  // Status Badge Styles
  badge: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePending: {
    backgroundColor: Colors.pending + '20',
  },
  badgePreparing: {
    backgroundColor: Colors.preparing + '20',
  },
  badgeReady: {
    backgroundColor: Colors.ready + '20',
  },
  badgeDelivered: {
    backgroundColor: Colors.delivered + '20',
  },
  badgeCancelled: {
    backgroundColor: Colors.cancelled + '20',
  },
  badgeText: {
    fontSize: Layout.fontSize.xs,
    fontWeight: '600',
  },
  badgeTextPending: {
    color: Colors.pending,
  },
  badgeTextPreparing: {
    color: Colors.preparing,
  },
  badgeTextReady: {
    color: Colors.ready,
  },
  badgeTextDelivered: {
    color: Colors.delivered,
  },
  badgeTextCancelled: {
    color: Colors.cancelled,
  },
  
  // Divider Styles
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Layout.spacing.medium,
  },
  dividerLight: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: Layout.spacing.small,
  },
  
  // Loading and Empty States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.spacing.xl,
  },
  emptyText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Layout.spacing.medium,
  },
}); 