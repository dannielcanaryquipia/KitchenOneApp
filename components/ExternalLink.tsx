import { Link } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { Platform, GestureResponderEvent } from 'react-native';
import type { MouseEvent } from 'react';

export function ExternalLink(
  props: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }
) {
  return (
    <Link
      target="_blank"
      {...props}
      href={props.href as any}
      onPress={(e: GestureResponderEvent | MouseEvent<HTMLAnchorElement>) => {
        if (Platform.OS !== 'web') {
          if ('preventDefault' in e && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
          WebBrowser.openBrowserAsync(props.href as string);
        }
      }}
    />
  );
}
