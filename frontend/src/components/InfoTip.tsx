import React, {useState} from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS} from '../theme';

/* ============================================================
   InfoTip

   A small round "i" button. Tapping it opens a card that explains
   one thing in plain words: what it is, the steps to do it, an
   example, and optional links. Used next to labels all over the
   app so a first-time user never has to guess.

   <InfoTip title="Branch" body="..." steps={['...']} />
   ============================================================ */

export type TipLink = {label: string; url?: string; onPress?: () => void};

export type TipContent = {
  title: string;
  body: string;
  steps?: string[];
  example?: string;
  links?: TipLink[];
};

type Props = TipContent & {
  /* Visual size of the button. */
  size?: number;
  /* Light button for dark surfaces. */
  light?: boolean;
  /* Optional custom trigger. Receives an onPress to open the card. */
  trigger?: (open: () => void) => React.ReactNode;
  style?: any;
};

export const TipCard = ({
  title,
  body,
  steps,
  example,
  links,
  onClose,
}: TipContent & {onClose: () => void}) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <View style={styles.cardIcon}>
        <Text style={styles.cardIconText}>i</Text>
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>

    <ScrollView
      style={styles.cardScroll}
      contentContainerStyle={styles.cardBody}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.text}>{body}</Text>

      {steps && steps.length > 0 ? (
        <View style={styles.steps}>
          {steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {example ? (
        <View style={styles.example}>
          <Text style={styles.exampleLabel}>EXAMPLE</Text>
          <Text style={styles.exampleText}>{example}</Text>
        </View>
      ) : null}

      {links && links.length > 0 ? (
        <View style={styles.links}>
          {links.map(link => (
            <Pressable
              key={link.label}
              accessibilityRole="button"
              onPress={() => {
                if (link.onPress) {
                  link.onPress();
                } else if (link.url) {
                  Linking.openURL(link.url).catch(() => undefined);
                }
              }}
              style={({pressed}) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.linkText}>{link.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>

    <Pressable
      accessibilityRole="button"
      onPress={onClose}
      style={({pressed}) => [styles.close, pressed && styles.pressed]}>
      <Text style={styles.closeText}>Got it</Text>
    </Pressable>
  </View>
);

const InfoTip = ({size = 18, light = false, trigger, style, ...content}: Props) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`What is ${content.title}`}
          hitSlop={10}
          onPress={() => setOpen(true)}
          style={({pressed}) => [
            styles.button,
            light && styles.buttonLight,
            {width: size, height: size, borderRadius: size / 2},
            pressed && styles.pressed,
            style,
          ]}>
          <Text
            style={[
              styles.buttonText,
              light && styles.buttonTextLight,
              {fontSize: Math.max(10, size * 0.6)},
            ]}>
            i
          </Text>
        </Pressable>
      )}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <TipCard {...content} onClose={() => setOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default InfoTip;

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.mist,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginLeft: 6,
  },
  buttonLight: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  buttonText: {
    color: COLORS.teal,
    fontWeight: '800',
    fontStyle: 'italic',
    lineHeight: 14,
  },
  buttonTextLight: {color: '#FFFFFF'},
  pressed: {opacity: 0.7},

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 44, 0.55)',
    justifyContent: 'center',
    padding: 22,
  },
  sheet: {width: '100%'},

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    maxHeight: '85%',
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  cardIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardIconText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontStyle: 'italic',
    fontSize: 15,
  },
  cardTitle: {flex: 1, fontSize: 18, fontWeight: '800', color: COLORS.ink},
  cardScroll: {flexGrow: 0},
  cardBody: {paddingBottom: 4},
  text: {fontSize: 14.5, lineHeight: 21, color: COLORS.ink},

  steps: {marginTop: 12},
  step: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8},
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.mist,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  stepNumberText: {fontSize: 12, fontWeight: '800', color: COLORS.teal},
  stepText: {flex: 1, fontSize: 14, lineHeight: 20, color: COLORS.ink},

  example: {
    marginTop: 12,
    backgroundColor: '#0E3A47',
    borderRadius: 12,
    padding: 12,
  },
  exampleLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#8FDCCD',
    marginBottom: 6,
  },
  exampleText: {
    fontFamily: 'monospace',
    fontSize: 13,
    lineHeight: 19,
    color: '#F2FBFA',
  },

  links: {marginTop: 12, flexDirection: 'row', flexWrap: 'wrap'},
  link: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.mist,
    marginRight: 8,
    marginBottom: 8,
  },
  linkText: {fontSize: 13, fontWeight: '700', color: COLORS.teal},

  close: {
    marginTop: 12,
    alignSelf: 'flex-end',
    backgroundColor: COLORS.teal,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  closeText: {color: '#FFFFFF', fontWeight: '800', fontSize: 14},
});
