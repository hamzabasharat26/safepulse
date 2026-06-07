import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';

interface DividerProps {
  style?: ViewStyle;
  strong?: boolean;
}

export const Divider: React.FC<DividerProps> = ({ style, strong = false }) => {
  return (
    <View 
      style={[
        styles.divider, 
        { backgroundColor: strong ? Colors.border : Colors.borderLight },
        style
      ]} 
    />
  );
};

const styles = StyleSheet.create({
  divider: {
    height: 1,
    width: '100%',
  },
});
