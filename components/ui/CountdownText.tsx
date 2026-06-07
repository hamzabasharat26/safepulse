import React, { useEffect, useRef } from 'react';
import { StyleSheet, Animated, Text } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';

interface CountdownTextProps {
  seconds: number;
}

export const CountdownText: React.FC<CountdownTextProps> = ({ seconds }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (seconds > 0) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [seconds]);

  if (seconds <= 0) return null;

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <Text style={styles.text}>Re-hiding in {seconds}…</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  text: {
    color: Colors.masked,
    fontSize: Typography.tiny.fontSize,
    lineHeight: Typography.tiny.lineHeight,
    fontFamily: Typography.tiny.fontFamily,
    fontWeight: '500',
  },
});
