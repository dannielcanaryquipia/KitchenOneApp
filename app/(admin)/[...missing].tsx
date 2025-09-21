import { Redirect } from 'expo-router';

export default function NotFoundScreen() {
  // Redirect to the admin dashboard if the route doesn't exist
  return <Redirect href="/(admin)" />;
}
