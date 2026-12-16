// import React, {useEffect, useRef, useState} from 'react';
// import {
//   Animated,
//   Easing,
//   KeyboardAvoidingView,
//   Platform,
//   Pressable,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from 'react-native';
// import {useSafeAreaInsets} from 'react-native-safe-area-context';
// import {COLORS, g} from '../theme';
// import {Brand, PrimaryButton, StatusChip} from '../components/ui';
// import APP_NAME from '../constants';
// import {sendRegistrationOtp} from '../services/auth.api';
//
// const ROLES = [
//   'Student',
//   'Developer',
//   'Business Owner',
//   'Enthusiast',
//   'Other',
// ];
//
// /* ------------------------------------------------------------
//    Animated check that pops in when a field becomes valid
//    ------------------------------------------------------------ */
//
// const ValidBadge = ({visible}: {visible: boolean}) => {
//   const scale = useRef(new Animated.Value(0)).current;
//
//   useEffect(() => {
//     Animated.spring(scale, {
//       toValue: visible ? 1 : 0,
//       damping: 11,
//       stiffness: 220,
//       useNativeDriver: true,
//     }).start();
//   }, [scale, visible]);
//
//   return (
//     <Animated.View style={[styles.validBadge, {transform: [{scale}]}]}>
//       <Text style={styles.validBadgeText}>✓</Text>
//     </Animated.View>
//   );
// };
//
// /* ------------------------------------------------------------
//    Input with animated focus border and validity badge
//    ------------------------------------------------------------ */
//
// type InputFieldProps = {
//   label: string;
//   value: string;
//   onChangeText: (text: string) => void;
//   placeholder: string;
//   keyboardType?: 'default' | 'email-address';
//   secureTextEntry?: boolean;
//   autoCapitalize?: 'none' | 'sentences' | 'words';
//   valid?: boolean;
//   rightElement?: React.ReactNode;
// };
//
// const InputField = ({
//   label,
//   value,
//   onChangeText,
//   placeholder,
//   keyboardType = 'default',
//   secureTextEntry = false,
//   autoCapitalize = 'sentences',
//   valid = false,
//   rightElement,
// }: InputFieldProps) => {
//   const [focused, setFocused] = useState(false);
//
//   const focusAnim = useRef(new Animated.Value(0)).current;
//
//   useEffect(() => {
//     Animated.timing(focusAnim, {
//       toValue: focused ? 1 : 0,
//       duration: 180,
//       easing: Easing.out(Easing.ease),
//       useNativeDriver: false,
//     }).start();
//   }, [focusAnim, focused]);
//
//   const borderColor = focusAnim.interpolate({
//     inputRange: [0, 1],
//     outputRange: [COLORS.sandLine, COLORS.teal],
//   });
//
//   return (
//     <View style={styles.fieldContainer}>
//       <Text style={[g.label, styles.fieldLabel]}>{label}</Text>
//
//       <Animated.View style={[styles.inputWrapper, {borderColor}]}>
//         <TextInput
//           value={value}
//           onChangeText={onChangeText}
//           placeholder={placeholder}
//           placeholderTextColor={COLORS.placeholder}
//           keyboardType={keyboardType}
//           secureTextEntry={secureTextEntry}
//           autoCapitalize={autoCapitalize}
//           autoCorrect={false}
//           onFocus={() => setFocused(true)}
//           onBlur={() => setFocused(false)}
//           style={styles.input}
//         />
//
//         <ValidBadge visible={valid} />
//         {rightElement}
//       </Animated.View>
//     </View>
//   );
// };
//
// /* ------------------------------------------------------------
//    Screen
//    ------------------------------------------------------------ */
//
// const RegisterScreen = () => {
//   const insets = useSafeAreaInsets();
//
//   const [name, setName] = useState('');
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [confirmPassword, setConfirmPassword] = useState('');
//
//   const [role, setRole] = useState('');
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//
//   const [consent, setConsent] = useState(false);
//
//   const screenOpacity = useRef(new Animated.Value(0)).current;
//   const screenTranslate = useRef(new Animated.Value(26)).current;
//   const progressAnim = useRef(new Animated.Value(0)).current;
//   const drift = useRef(new Animated.Value(0)).current;
//
//   // Per-field checks, mirrors the pieces of isFormValid below
//   const nameValid = name.trim().length >= 2;
//   const emailValid = email.trim().length > 0;
//   const passwordValid = password.length >= 8;
//   const confirmValid = passwordValid && confirmPassword === password;
//   const roleValid = role.length > 0;
//
//   const completed = [
//     nameValid,
//     emailValid,
//     passwordValid,
//     confirmValid,
//     roleValid,
//     consent,
//   ].filter(Boolean).length;
//
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(screenOpacity, {
//         toValue: 1,
//         duration: 600,
//         easing: Easing.out(Easing.ease),
//         useNativeDriver: true,
//       }),
//       Animated.spring(screenTranslate, {
//         toValue: 0,
//         tension: 55,
//         friction: 8,
//         useNativeDriver: true,
//       }),
//     ]).start();
//
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(drift, {
//           toValue: 1,
//           duration: 7500,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//         Animated.timing(drift, {
//           toValue: 0,
//           duration: 7500,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//       ]),
//     ).start();
//   }, [drift, screenOpacity, screenTranslate]);
//
//   // Progress bar follows form completion
//   useEffect(() => {
//     Animated.timing(progressAnim, {
//       toValue: completed / 6,
//       duration: 400,
//       easing: Easing.out(Easing.cubic),
//       useNativeDriver: false,
//     }).start();
//   }, [completed, progressAnim]);
//
//   const pressButton = async () => {
//     try {
//       const response = await sendRegistrationOtp(name.trim(), email.trim());
//
//       console.log('OTP response:', response);
//
//       // OTP screen/state will be added next.
//     } catch (error) {
//       console.error('Registration OTP error:', error);
//     }
//   };
//
//   const isFormValid =
//     name.trim().length >= 2 &&
//     email.trim().length > 0 &&
//     password.length >= 8 &&
//     confirmPassword === password &&
//     role.length > 0 &&
//     consent;
//
//   const floatBy = (value: Animated.Value, distance: number) =>
//     value.interpolate({
//       inputRange: [0, 1],
//       outputRange: [0, distance],
//     });
//
//   return (
//     <View style={g.screenLight}>
//       <StatusBar barStyle="dark-content" backgroundColor={COLORS.cream} />
//
//       <Animated.View
//         style={[
//           styles.tealGlow,
//           {transform: [{translateY: floatBy(drift, 22)}]},
//         ]}
//       />
//       <Animated.View
//         style={[
//           styles.sandGlow,
//           {transform: [{translateY: floatBy(drift, -18)}]},
//         ]}
//       />
//
//       <KeyboardAvoidingView
//         style={styles.keyboardView}
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
//         <ScrollView
//           contentContainerStyle={[
//             g.scroll,
//             {
//               paddingTop: insets.top + 16,
//               paddingBottom: insets.bottom + 28,
//             },
//           ]}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}>
//           <Animated.View
//             style={[
//               styles.container,
//               {
//                 opacity: screenOpacity,
//                 transform: [{translateY: screenTranslate}],
//               },
//             ]}>
//             {/* Top row */}
//             <View style={styles.topRow}>
//               <Brand size={32} />
//               <StatusChip label="new node" />
//             </View>
//
//             {/* Header */}
//             <View style={styles.header}>
//               <Text style={g.titleLight}>
//                 Start hosting{'\n'}from your pocket.
//               </Text>
//
//               <Text style={g.subtitleLight}>
//                 Create an account and put your first phone to work in
//                 minutes.
//               </Text>
//             </View>
//
//             {/* Setup progress */}
//             <View style={styles.progressCard}>
//               <View style={styles.progressTop}>
//                 <Text style={g.label}>Account setup</Text>
//                 <Text style={styles.progressCount}>{completed}/6</Text>
//               </View>
//               <View style={g.progressTrack}>
//                 <Animated.View
//                   style={[
//                     g.progressFill,
//                     {
//                       width: progressAnim.interpolate({
//                         inputRange: [0, 1],
//                         outputRange: ['0%', '100%'],
//                       }),
//                     },
//                   ]}
//                 />
//               </View>
//             </View>
//
//             {/* Section: your details */}
//             <View style={g.card}>
//               <Text style={g.cardTitle}>Your details</Text>
//               <View style={styles.sectionBody}>
//                 <InputField
//                   label="Full name"
//                   value={name}
//                   onChangeText={setName}
//                   placeholder="Your name"
//                   autoCapitalize="words"
//                   valid={nameValid}
//                 />
//
//                 <InputField
//                   label="Email address"
//                   value={email}
//                   onChangeText={setEmail}
//                   placeholder="you@example.com"
//                   keyboardType="email-address"
//                   autoCapitalize="none"
//                   valid={emailValid}
//                 />
//               </View>
//             </View>
//
//             {/* Section: security */}
//             <View style={g.card}>
//               <Text style={g.cardTitle}>Security</Text>
//               <View style={styles.sectionBody}>
//                 <InputField
//                   label="Password"
//                   value={password}
//                   onChangeText={setPassword}
//                   placeholder="At least 8 characters"
//                   secureTextEntry={!showPassword}
//                   autoCapitalize="none"
//                   valid={passwordValid}
//                   rightElement={
//                     <Pressable
//                       onPress={() => setShowPassword(prev => !prev)}
//                       style={styles.visibilityButton}>
//                       <Text style={styles.visibilityText}>
//                         {showPassword ? 'Hide' : 'Show'}
//                       </Text>
//                     </Pressable>
//                   }
//                 />
//
//                 <InputField
//                   label="Confirm password"
//                   value={confirmPassword}
//                   onChangeText={setConfirmPassword}
//                   placeholder="Enter your password again"
//                   secureTextEntry={!showConfirmPassword}
//                   autoCapitalize="none"
//                   valid={confirmValid}
//                   rightElement={
//                     <Pressable
//                       onPress={() => setShowConfirmPassword(prev => !prev)}
//                       style={styles.visibilityButton}>
//                       <Text style={styles.visibilityText}>
//                         {showConfirmPassword ? 'Hide' : 'Show'}
//                       </Text>
//                     </Pressable>
//                   }
//                 />
//               </View>
//             </View>
//
//             {/* Section: role chips */}
//             <View style={g.card}>
//               <Text style={g.cardTitle}>I am a</Text>
//               <View style={styles.chipWrap}>
//                 {ROLES.map(item => {
//                   const selected = role === item;
//                   return (
//                     <Pressable
//                       key={item}
//                       onPress={() => setRole(item)}
//                       style={[styles.chip, selected && styles.chipSelected]}>
//                       <Text
//                         style={[
//                           styles.chipText,
//                           selected && styles.chipTextSelected,
//                         ]}>
//                         {item}
//                       </Text>
//                     </Pressable>
//                   );
//                 })}
//               </View>
//             </View>
//
//             {/* Consent */}
//             <Pressable
//               onPress={() => setConsent(prev => !prev)}
//               style={styles.consentRow}>
//               <View
//                 style={[styles.checkbox, consent && styles.checkboxChecked]}>
//                 {consent && <Text style={styles.checkboxTick}>✓</Text>}
//               </View>
//
//               <Text style={styles.consentText}>
//                 I agree to the{' '}
//                 <Text style={styles.consentLink}>Terms of Service</Text> and{' '}
//                 <Text style={styles.consentLink}>Privacy Policy</Text>.
//               </Text>
//             </Pressable>
//
//             {/* CTA */}
//             <PrimaryButton
//               label="Verify email"
//               onPress={pressButton}
//               disabled={!isFormValid}
//             />
//
//             {/* Bottom */}
//             <View style={styles.loginRow}>
//               <Text style={styles.loginText}>Already have an account?</Text>
//
//               <Pressable>
//                 <Text style={g.linkText}> Sign in</Text>
//               </Pressable>
//             </View>
//           </Animated.View>
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </View>
//   );
// };
//
// export default RegisterScreen;
//
// const styles = StyleSheet.create({
//   keyboardView: {
//     flex: 1,
//   },
//
//   container: {
//     width: '100%',
//     maxWidth: 520,
//     alignSelf: 'center',
//   },
//
//   tealGlow: {
//     position: 'absolute',
//     width: 290,
//     height: 290,
//     borderRadius: 170,
//     backgroundColor: COLORS.softTeal,
//     top: -140,
//     left: -100,
//     opacity: 0.8,
//   },
//
//   sandGlow: {
//     position: 'absolute',
//     width: 240,
//     height: 240,
//     borderRadius: 150,
//     backgroundColor: COLORS.sand,
//     bottom: -110,
//     right: -90,
//     opacity: 0.5,
//   },
//
//   topRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 28,
//   },
//
//   header: {
//     marginBottom: 22,
//   },
//
//   progressCard: {
//     backgroundColor: COLORS.white,
//     borderRadius: 18,
//     borderWidth: 1,
//     borderColor: COLORS.sandLine,
//     padding: 15,
//     marginBottom: 16,
//   },
//
//   progressTop: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 10,
//   },
//
//   progressCount: {
//     fontSize: 12,
//     fontWeight: '800',
//     color: COLORS.teal,
//   },
//
//   sectionBody: {
//     marginTop: 12,
//   },
//
//   fieldContainer: {
//     marginBottom: 14,
//   },
//
//   fieldLabel: {
//     marginBottom: 7,
//   },
//
//   inputWrapper: {
//     minHeight: 54,
//     borderWidth: 1,
//     borderRadius: 16,
//     backgroundColor: COLORS.creamSoft,
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 15,
//   },
//
//   input: {
//     flex: 1,
//     height: 52,
//     fontSize: 15,
//     color: COLORS.ink,
//     paddingVertical: 0,
//   },
//
//   validBadge: {
//     width: 20,
//     height: 20,
//     borderRadius: 10,
//     backgroundColor: COLORS.teal,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginLeft: 8,
//   },
//
//   validBadgeText: {
//     fontSize: 11,
//     fontWeight: '800',
//     color: COLORS.cream,
//   },
//
//   visibilityButton: {
//     paddingLeft: 10,
//     paddingVertical: 8,
//   },
//
//   visibilityText: {
//     fontSize: 12,
//     fontWeight: '800',
//     color: COLORS.teal,
//   },
//
//   chipWrap: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 9,
//     marginTop: 12,
//   },
//
//   chip: {
//     paddingHorizontal: 15,
//     paddingVertical: 11,
//     borderRadius: 999,
//     backgroundColor: COLORS.creamSoft,
//     borderWidth: 1,
//     borderColor: COLORS.sandLine,
//   },
//
//   chipSelected: {
//     backgroundColor: COLORS.teal,
//     borderColor: COLORS.teal,
//   },
//
//   chipText: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: '#5C6A62',
//   },
//
//   chipTextSelected: {
//     color: COLORS.cream,
//     fontWeight: '800',
//   },
//
//   consentRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginTop: 4,
//     marginBottom: 22,
//     paddingRight: 5,
//   },
//
//   checkbox: {
//     width: 22,
//     height: 22,
//     borderRadius: 8,
//     borderWidth: 1.5,
//     borderColor: COLORS.sand,
//     backgroundColor: COLORS.white,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 10,
//     marginTop: 1,
//   },
//
//   checkboxChecked: {
//     backgroundColor: COLORS.teal,
//     borderColor: COLORS.teal,
//   },
//
//   checkboxTick: {
//     color: COLORS.cream,
//     fontSize: 13,
//     fontWeight: '800',
//   },
//
//   consentText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 19,
//     color: COLORS.muted,
//   },
//
//   consentLink: {
//     color: COLORS.teal,
//     fontWeight: '700',
//   },
//
//   loginRow: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 22,
//   },
//
//   loginText: {
//     fontSize: 13,
//     color: COLORS.mutedSand,
//   },
// });

import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {KeyboardScrollView} from '../components/KeyboardScroll';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, g} from '../theme';
import {Brand, StatusChip} from '../components/ui';
import {
  completeRegistration,
  sendRegistrationOtp,
} from '../services/auth.api';

type Props = {
  navigation: any;
};

const ROLES = [
  'Student',
  'Developer',
  'Business Owner',
  'Enthusiast',
  'Other',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------
   Animated check that pops in when a field becomes valid
   ------------------------------------------------------------ */

const ValidBadge = ({visible}: {visible: boolean}) => {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: visible ? 1 : 0,
      damping: 11,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [scale, visible]);

  return (
    <Animated.View style={[styles.validBadge, {transform: [{scale}]}]}>
      <Text style={styles.validBadgeText}>✓</Text>
    </Animated.View>
  );
};

/* ------------------------------------------------------------
   Input with animated focus border and validity badge
   ------------------------------------------------------------ */

type InputFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  valid?: boolean;
  rightElement?: React.ReactNode;
};

const InputField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  valid = false,
  rightElement,
}: InputFieldProps) => {
  const [focused, setFocused] = useState(false);

  const focusAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(focusAnim, {
      toValue: focused ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [focusAnim, focused]);

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [COLORS.line, COLORS.teal],
  });

  const backgroundColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [COLORS.field, COLORS.white],
  });

  return (
    <View style={styles.fieldContainer}>
      <Text style={[g.label, styles.fieldLabel]}>{label}</Text>

      <Animated.View
        style={[styles.inputWrapper, {borderColor, backgroundColor}]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.placeholder}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />

        <ValidBadge visible={valid} />
        {rightElement}
      </Animated.View>
    </View>
  );
};

/* ------------------------------------------------------------
   Screen
   ------------------------------------------------------------ */

const RegisterScreen = ({navigation}: Props) => {
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [role, setRole] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [consent, setConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Step two: the code mailed to the address above.
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState('');
  const otpValid = /^\d{4,8}$/.test(otp.trim());

  const screenOpacity = useRef(new Animated.Value(0)).current;
  const screenTranslate = useRef(new Animated.Value(26)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;

  // Per-field checks. isFormValid is built from these so they never drift apart.
  const nameValid = name.trim().length >= 2;
  const emailValid = EMAIL_PATTERN.test(email.trim());
  const passwordValid = password.length >= 8;
  const confirmValid = passwordValid && confirmPassword === password;
  const roleValid = role.length > 0;

  const checks = [
    nameValid,
    emailValid,
    passwordValid,
    confirmValid,
    roleValid,
    consent,
  ];
  const completed = checks.filter(Boolean).length;
  const isFormValid = completed === checks.length;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(screenTranslate, {
        toValue: 0,
        tension: 55,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 7500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 7500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [drift, screenOpacity, screenTranslate]);

  // Progress bar follows form completion
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: completed / checks.length,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [completed, checks.length, progressAnim]);

  const sendCode = async () => {
    setError('');
    setMessage('');

    try {
      setLoading(true);

      await sendRegistrationOtp(name.trim(), email.trim());

      setOtp('');
      setCodeSent(true);
      setMessage(`We sent a verification code to ${email.trim()}.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to send the verification code.');
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async () => {
    setError('');
    setMessage('');

    try {
      setLoading(true);

      await completeRegistration({
        name: name.trim(),
        email: email.trim(),
        password,
        otp: otp.trim(),
        roleType: role,
        consent: {termsAccepted: consent, privacyPolicyAccepted: consent},
      });

      setMessage('Account created. Sign in to continue.');
      navigation.navigate('Login');
    } catch (err: any) {
      setError(err?.message || 'Unable to create the account.');
    } finally {
      setLoading(false);
    }
  };

  const pressButton = () => (codeSent ? createAccount() : sendCode());

  const canSubmit = codeSent ? isFormValid && otpValid : isFormValid;

  const floatBy = (value: Animated.Value, distance: number) =>
    value.interpolate({
      inputRange: [0, 1],
      outputRange: [0, distance],
    });

  const renderVisibilityToggle = (shown: boolean, toggle: () => void) => (
    <Pressable onPress={toggle} hitSlop={8} style={styles.visibilityButton}>
      <Text style={styles.visibilityText}>{shown ? 'Hide' : 'Show'}</Text>
    </Pressable>
  );

  const entrance = {
    opacity: screenOpacity,
    transform: [{translateY: screenTranslate}],
  };

  return (
    <View style={g.screenLight}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.teal} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <KeyboardScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* ---------- Teal header with progress ---------- */}
          <View style={[styles.header, {paddingTop: insets.top + 16}]}>
            <Animated.View
              style={[
                styles.ringLarge,
                {transform: [{translateY: floatBy(drift, 18)}]},
              ]}
            />
            <Animated.View
              style={[
                styles.discSmall,
                {transform: [{translateY: floatBy(drift, -14)}]},
              ]}
            />

            <Animated.View style={[styles.headerInner, entrance]}>
              <View style={styles.topRow}>
                <Brand light size={32} />
                <StatusChip label="new node" />
              </View>

              <Text style={g.titleDark}>
                Start hosting{'\n'}from your pocket.
              </Text>

              <Text style={[g.subtitleDark, styles.subtitle]}>
                Create an account and put your first phone to work in
                minutes.
              </Text>

              <View style={styles.progressWrap}>
                <View style={styles.progressTop}>
                  <Text style={styles.progressLabel}>Account setup</Text>
                  <Text style={styles.progressCount}>
                    {completed}/{checks.length}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <Animated.View
                    style={[
                      styles.progressFill,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        }),
                      },
                    ]}
                  />
                </View>
              </View>
            </Animated.View>
          </View>

          {/* ---------- Form cards ---------- */}
          <Animated.View style={[styles.formArea, entrance]}>
            {/* Your details */}
            <View style={[styles.card, styles.cardFirst]}>
              <Text style={g.cardTitle}>Your details</Text>
              <View style={styles.sectionBody}>
                <InputField
                  label="Full name"
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  autoCapitalize="words"
                  valid={nameValid}
                />

                <InputField
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  valid={emailValid}
                />
              </View>
            </View>

            {/* Security */}
            <View style={styles.card}>
              <Text style={g.cardTitle}>Security</Text>
              <View style={styles.sectionBody}>
                <InputField
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 8 characters"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  valid={passwordValid}
                  rightElement={renderVisibilityToggle(showPassword, () =>
                    setShowPassword(prev => !prev),
                  )}
                />

                <InputField
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Enter your password again"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  valid={confirmValid}
                  rightElement={renderVisibilityToggle(
                    showConfirmPassword,
                    () => setShowConfirmPassword(prev => !prev),
                  )}
                />
              </View>
            </View>

            {/* Role chips */}
            <View style={styles.card}>
              <Text style={g.cardTitle}>I am a</Text>
              <View style={styles.chipWrap}>
                {ROLES.map(item => {
                  const selected = role === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setRole(item)}
                      style={[styles.chip, selected && styles.chipSelected]}>
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Consent */}
            <Pressable
              onPress={() => setConsent(prev => !prev)}
              style={styles.consentRow}>
              <View
                style={[styles.checkbox, consent && styles.checkboxChecked]}>
                {consent && <Text style={styles.checkboxTick}>✓</Text>}
              </View>

              <Text style={styles.consentText}>
                I agree to the{' '}
                <Text style={styles.consentLink}>Terms of Service</Text> and{' '}
                <Text style={styles.consentLink}>Privacy Policy</Text>.
              </Text>
            </Pressable>

            {/* Verification code, shown once it has been sent */}
            {codeSent && (
              <View style={styles.card}>
                <Text style={g.cardTitle}>Verification code</Text>
                <View style={styles.sectionBody}>
                  <InputField
                    label="Code from your email"
                    value={otp}
                    onChangeText={text => setOtp(text.replace(/\D/g, ''))}
                    placeholder="6 digit code"
                    keyboardType="number-pad"
                    autoCapitalize="none"
                    valid={otpValid}
                  />
                  <Pressable onPress={sendCode} disabled={loading} hitSlop={8}>
                    <Text style={g.linkText}>Send a new code</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Feedback */}
            {(error || message) && (
              <View
                style={[
                  styles.messageBox,
                  error ? styles.errorBox : styles.successBox,
                ]}>
                <View
                  style={[
                    styles.messageDot,
                    error ? styles.errorDot : styles.successDot,
                  ]}
                />
                <Text
                  style={[
                    styles.messageText,
                    error ? styles.errorText : styles.successText,
                  ]}>
                  {error || message}
                </Text>
              </View>
            )}

            {/* CTA */}
            <Pressable
              onPress={pressButton}
              disabled={!canSubmit || loading}
              style={({pressed}) => [
                styles.cta,
                !canSubmit && styles.ctaDisabled,
                pressed && styles.ctaPressed,
              ]}>
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.ctaText}>
                    {codeSent ? 'Create account' : 'Verify email'}
                  </Text>
                  <View style={styles.ctaArrowTile}>
                    <Text style={styles.ctaArrow}>→</Text>
                  </View>
                </>
              )}
            </Pressable>

            {/* Bottom */}
            <View
              style={[styles.loginRow, {paddingBottom: insets.bottom + 24}]}>
              <Text style={styles.loginText}>Already have an account?</Text>

              <Pressable onPress={() => navigation.navigate('Login')}>
                <Text style={g.linkText}> Sign in</Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
  },

  /* Header */

  header: {
    backgroundColor: COLORS.teal,
    paddingHorizontal: 24,
    paddingBottom: 64,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },

  headerInner: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },

  ringLarge: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.14)',
    top: -110,
    left: -90,
  },

  discSmall: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(194,222,220,0.12)',
    bottom: -50,
    right: -60,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 26,
  },

  subtitle: {
    maxWidth: 330,
  },

  progressWrap: {
    marginTop: 22,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(11,76,89,0.45)',
  },

  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.tealTextSoft,
  },

  progressCount: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },

  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },

  /* Form area */

  formArea: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 18,
    marginBottom: 14,
    shadowColor: COLORS.shadowTeal,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 8},
    elevation: 3,
  },

  // Overlaps the teal header
  cardFirst: {
    marginTop: -40,
    shadowOpacity: 0.14,
    elevation: 8,
  },

  sectionBody: {
    marginTop: 14,
  },

  fieldContainer: {
    marginBottom: 14,
  },

  fieldLabel: {
    marginBottom: 7,
  },

  inputWrapper: {
    minHeight: 54,
    borderWidth: 1.5,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },

  input: {
    flex: 1,
    height: 52,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 0,
  },

  validBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  validBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },

  visibilityButton: {
    paddingLeft: 10,
    paddingVertical: 8,
  },

  visibilityText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.teal,
  },

  /* Role chips */

  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 14,
  },

  chip: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: COLORS.field,
    borderWidth: 1.5,
    borderColor: COLORS.line,
  },

  chipSelected: {
    backgroundColor: COLORS.teal,
    borderColor: COLORS.teal,
  },

  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
  },

  chipTextSelected: {
    color: COLORS.white,
    fontWeight: '800',
  },

  /* Consent */

  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
    marginBottom: 20,
    paddingHorizontal: 4,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.placeholder,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },

  checkboxChecked: {
    backgroundColor: COLORS.teal,
    borderColor: COLORS.teal,
  },

  checkboxTick: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  consentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
  },

  consentLink: {
    color: COLORS.teal,
    fontWeight: '700',
  },

  /* Messages */

  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    marginBottom: 14,
  },

  successBox: {backgroundColor: COLORS.mist},
  errorBox: {backgroundColor: COLORS.errorBg},

  messageDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  successDot: {backgroundColor: COLORS.teal},
  errorDot: {backgroundColor: COLORS.error},

  messageText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },

  successText: {color: COLORS.tealDark},
  errorText: {color: COLORS.errorText},

  /* CTA */

  cta: {
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.tealDark,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 8},
    elevation: 6,
  },

  ctaDisabled: {
    opacity: 0.45,
    shadowOpacity: 0,
    elevation: 0,
  },

  ctaPressed: {
    opacity: 0.9,
    transform: [{scale: 0.98}],
  },

  ctaText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },

  ctaArrowTile: {
    position: 'absolute',
    right: 8,
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ctaArrow: {
    fontSize: 19,
    color: COLORS.white,
    fontWeight: '600',
  },

  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },

  loginText: {
    fontSize: 13,
    color: COLORS.muted,
  },
});
