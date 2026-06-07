import React from 'react';
import { StyleSheet, View, Text, Image, ViewStyle, TextStyle } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius } from '../../constants/spacing';

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  uri,
  size = 40,
  style,
  textStyle,
}) => {
  const getInitials = (fullName: string) => {
    if (!fullName) return '?';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fullName.slice(0, Math.min(2, fullName.length)).toUpperCase();
  };

  const initials = getInitials(name);
  const fontSize = size * 0.4;

  return (
    <View 
      style={[
        styles.avatarCircle, 
        { 
          width: size, 
          height: size, 
          borderRadius: size / 2 
        }, 
        style
      ]}
    >
      {uri ? (
        <Image 
          source={{ uri }} 
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      ) : (
        <Text 
          style={[
            styles.initials, 
            { 
              fontSize, 
              lineHeight: size 
            }, 
            textStyle
          ]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  avatarCircle: {
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  initials: {
    color: Colors.primary,
    fontWeight: '700',
    fontFamily: Typography.bodyBold.fontFamily,
    textAlign: 'center',
  },
});
