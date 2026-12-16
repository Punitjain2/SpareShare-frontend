// import React, {useEffect, useRef, useState} from 'react';
// import {
//   ActivityIndicator,
//   Animated,
//   Dimensions,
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
// import {Brand, StatusChip} from '../components/ui';
// import APP_NAME from '../constants';
//
// import {
//   loginWithOtp,
//   loginWithPassword,
//   resetPassword,
//   sendForgotPasswordOtp,
//   sendLoginOtp,
// } from '../services/auth.api';
// import {saveSession} from '../storage/appStorage';
//
// const {width} = Dimensions.get('window');
//
// type Props = {
//   navigation: any;
// };
//
// type Mode = 'password' | 'otp' | 'forgot';
//
// const LoginScreen = ({navigation}: Props) => {
//   const insets = useSafeAreaInsets();
//
//   const [mode, setMode] = useState<Mode>('password');
//
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//
//   const [otp, setOtp] = useState('');
//   const [newPassword, setNewPassword] = useState('');
//
//   const [otpSent, setOtpSent] = useState(false);
//   const [showPassword, setShowPassword] = useState(false);
//
//   const [loading, setLoading] = useState(false);
//   const [message, setMessage] = useState('');
//   const [error, setError] = useState('');
//
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const slideAnim = useRef(new Animated.Value(26)).current;
//   const modeAnim = useRef(new Animated.Value(1)).current;
//   const segAnim = useRef(new Animated.Value(0)).current;
//   const drift = useRef(new Animated.Value(0)).current;
//   const cursorBlink = useRef(new Animated.Value(1)).current;
//   const buttonScale = useRef(new Animated.Value(1)).current;
//
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(fadeAnim, {
//         toValue: 1,
//         duration: 650,
//         easing: Easing.out(Easing.cubic),
//         useNativeDriver: true,
//       }),
//       Animated.spring(slideAnim, {
//         toValue: 0,
//         damping: 15,
//         stiffness: 100,
//         useNativeDriver: true,
//       }),
//     ]).start();
//
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(drift, {
//           toValue: 1,
//           duration: 7000,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//         Animated.timing(drift, {
//           toValue: 0,
//           duration: 7000,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//       ]),
//     ).start();
//
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(cursorBlink, {
//           toValue: 0,
//           duration: 80,
//           delay: 480,
//           useNativeDriver: true,
//         }),
//         Animated.timing(cursorBlink, {
//           toValue: 1,
//           duration: 80,
//           delay: 480,
//           useNativeDriver: true,
//         }),
//       ]),
//     ).start();
//   }, [cursorBlink, drift, fadeAnim, slideAnim]);
//
//   const clearMessages = () => {
//     setError('');
//     setMessage('');
//   };
//
//   const animateButton = () => {
//     Animated.sequence([
//       Animated.spring(buttonScale, {
//         toValue: 0.97,
//         useNativeDriver: true,
//       }),
//       Animated.spring(buttonScale, {
//         toValue: 1,
//         useNativeDriver: true,
//       }),
//     ]).start();
//   };
//
//   const getDeviceId = () => {
//     return 'android-device';
//   };
//
//   /* =========================================================
//      PASSWORD LOGIN
//      ========================================================= */
//
//   const handlePasswordLogin = async () => {
//     clearMessages();
//
//     if (!email.trim() || !password) {
//       setError('Please enter your email and password.');
//       return;
//     }
//
//     try {
//       setLoading(true);
//
//       const response = await loginWithPassword(
//         email.trim(),
//         password,
//         getDeviceId(),
//       );
//
//       console.log('Password login response:', response);
//
//       setMessage('Signed in successfully.');
//
//       // Persist the session, then hand over to the setup flow,
//       // which decides between install and terminal on its own.
//       await saveSession({
//         email: email.trim(),
//         deviceId: getDeviceId(),
//         signedInAt: new Date().toISOString(),
//       });
//
//       navigation.reset({index: 0, routes: [{name: 'Setup'}]});
//     } catch (err: any) {
//       setError(
//         err?.message || 'Unable to sign in. Please check your details.',
//       );
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   /* =========================================================
//      SEND LOGIN OTP
//      ========================================================= */
//
//   const handleSendLoginOtp = async () => {
//     clearMessages();
//
//     if (!email.trim()) {
//       setError('Please enter your email address.');
//       return;
//     }
//
//     try {
//       setLoading(true);
//
//       const response = await sendLoginOtp(email.trim());
//
//       console.log('Login OTP response:', response);
//
//       setOtpSent(true);
//       setMessage('A verification code has been sent to your email.');
//     } catch (err: any) {
//       setError(err?.message || 'Unable to send the verification code.');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   /* =========================================================
//      LOGIN WITH OTP
//      ========================================================= */
//
//   const handleLoginWithOtp = async () => {
//     clearMessages();
//
//     if (!email.trim() || !otp.trim()) {
//       setError('Please enter your email and verification code.');
//       return;
//     }
//
//     try {
//       setLoading(true);
//
//       const response = await loginWithOtp(
//         email.trim(),
//         otp.trim(),
//         getDeviceId(),
//       );
//
//       console.log('OTP login response:', response);
//
//       setMessage('Signed in successfully.');
//
//       // Persist the session, then hand over to the setup flow,
//       // which decides between install and terminal on its own.
//       await saveSession({
//         email: email.trim(),
//         deviceId: getDeviceId(),
//         signedInAt: new Date().toISOString(),
//       });
//
//       navigation.reset({index: 0, routes: [{name: 'Setup'}]});
//     } catch (err: any) {
//       setError(err?.message || 'Invalid or expired verification code.');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   /* =========================================================
//      FORGOT PASSWORD - SEND OTP
//      ========================================================= */
//
//   const handleForgotPasswordOtp = async () => {
//     clearMessages();
//
//     if (!email.trim()) {
//       setError('Please enter your email address.');
//       return;
//     }
//
//     try {
//       setLoading(true);
//
//       const response = await sendForgotPasswordOtp(email.trim());
//
//       console.log('Forgot password OTP response:', response);
//
//       setOtpSent(true);
//       setMessage('A password reset code has been sent to your email.');
//     } catch (err: any) {
//       setError(err?.message || 'Unable to send the password reset code.');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   /* =========================================================
//      RESET PASSWORD
//      ========================================================= */
//
//   const handleResetPassword = async () => {
//     clearMessages();
//
//     if (!email.trim() || !otp.trim() || !newPassword) {
//       setError('Please complete all the fields.');
//       return;
//     }
//
//     if (newPassword.length < 6) {
//       setError('Your new password must be at least 6 characters.');
//       return;
//     }
//
//     try {
//       setLoading(true);
//
//       const response = await resetPassword(
//         email.trim(),
//         otp.trim(),
//         newPassword,
//       );
//
//       console.log('Password reset response:', response);
//
//       setMessage('Password changed successfully.');
//
//       setMode('password');
//       setOtpSent(false);
//       setOtp('');
//       setNewPassword('');
//     } catch (err: any) {
//       setError(err?.message || 'Unable to reset your password.');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   /* =========================================================
//      SWITCH MODES
//      ========================================================= */
//
//   const switchMode = (newMode: Mode) => {
//     clearMessages();
//
//     setMode(newMode);
//     setOtp('');
//     setOtpSent(false);
//
//     modeAnim.setValue(0);
//     Animated.timing(modeAnim, {
//       toValue: 1,
//       duration: 320,
//       easing: Easing.out(Easing.cubic),
//       useNativeDriver: true,
//     }).start();
//
//     if (newMode === 'password' || newMode === 'otp') {
//       Animated.spring(segAnim, {
//         toValue: newMode === 'otp' ? 1 : 0,
//         damping: 16,
//         stiffness: 160,
//         useNativeDriver: true,
//       }).start();
//     }
//   };
//
//   /* =========================================================
//      SHARED PIECES
//      ========================================================= */
//
//   const renderField = (
//     label: string,
//     input: React.ReactNode,
//     labelRight?: React.ReactNode,
//   ) => (
//     <View style={styles.fieldContainer}>
//       <View style={styles.labelRow}>
//         <Text style={g.label}>{label}</Text>
//         {labelRight}
//       </View>
//       {input}
//     </View>
//   );
//
//   const renderEmailInput = (editable: boolean = true) => (
//     <View style={g.inputWrapper}>
//       <View style={g.inputIcon}>
//         <Text style={g.inputIconText}>@</Text>
//       </View>
//       <TextInput
//         value={email}
//         onChangeText={setEmail}
//         placeholder="you@example.com"
//         placeholderTextColor={COLORS.placeholder}
//         keyboardType="email-address"
//         autoCapitalize="none"
//         autoCorrect={false}
//         editable={editable}
//         style={g.input}
//       />
//     </View>
//   );
//
//   const renderOtpInput = () =>
//     renderField(
//       'Verification code',
//       <View style={g.inputWrapper}>
//         <View style={g.inputIcon}>
//           <Text style={g.inputIconText}>#</Text>
//         </View>
//         <TextInput
//           value={otp}
//           onChangeText={value => {
//             setOtp(value.replace(/\D/g, '').slice(0, 6));
//           }}
//           placeholder="••••••"
//           placeholderTextColor={COLORS.sand}
//           keyboardType="number-pad"
//           maxLength={6}
//           style={[g.input, styles.otpInput]}
//         />
//         <View style={styles.otpCount}>
//           <Text style={styles.otpCountText}>{otp.length}/6</Text>
//         </View>
//       </View>,
//     );
//
//   const renderMessages = () => {
//     if (!error && !message) {
//       return null;
//     }
//
//     return (
//       <View
//         style={[styles.messageBox, error ? styles.errorBox : styles.successBox]}>
//         <View
//           style={[
//             styles.messageDot,
//             error ? styles.errorDot : styles.successDot,
//           ]}
//         />
//         <Text
//           style={[
//             styles.messageText,
//             error ? styles.errorText : styles.successText,
//           ]}>
//           {error || message}
//         </Text>
//       </View>
//     );
//   };
//
//   const renderPrimaryButton = (text: string, onPress: () => void) => (
//     <Animated.View style={{transform: [{scale: buttonScale}]}}>
//       <Pressable
//         style={styles.primaryButton}
//         onPress={() => {
//           animateButton();
//           onPress();
//         }}
//         disabled={loading}>
//         {loading ? (
//           <ActivityIndicator color={COLORS.cream} />
//         ) : (
//           <>
//             <Text style={styles.primaryButtonText}>{text}</Text>
//             <View style={styles.arrowTile}>
//               <Text style={styles.arrow}>→</Text>
//             </View>
//           </>
//         )}
//       </Pressable>
//     </Animated.View>
//   );
//
//   /* =========================================================
//      MODES
//      ========================================================= */
//
//   const renderPasswordMode = () => (
//     <>
//       {renderField('Email', renderEmailInput())}
//
//       {renderField(
//         'Password',
//         <View style={g.inputWrapper}>
//           <View style={g.inputIcon}>
//             <Text style={g.inputIconText}>✱</Text>
//           </View>
//           <TextInput
//             value={password}
//             onChangeText={setPassword}
//             placeholder="Enter your password"
//             placeholderTextColor={COLORS.placeholder}
//             secureTextEntry={!showPassword}
//             style={g.input}
//           />
//           <Pressable
//             style={styles.eyeButton}
//             onPress={() => setShowPassword(!showPassword)}>
//             <Text style={styles.eye}>{showPassword ? 'Hide' : 'Show'}</Text>
//           </Pressable>
//         </View>,
//         <Pressable onPress={() => switchMode('forgot')}>
//           <Text style={styles.forgot}>Forgot password?</Text>
//         </Pressable>,
//       )}
//
//       {renderMessages()}
//
//       {renderPrimaryButton('Sign in', handlePasswordLogin)}
//     </>
//   );
//
//   const renderOtpMode = () => (
//     <>
//       {renderField('Email', renderEmailInput(!otpSent))}
//
//       {otpSent && renderOtpInput()}
//
//       {renderMessages()}
//
//       {!otpSent
//         ? renderPrimaryButton('Send verification code', handleSendLoginOtp)
//         : renderPrimaryButton('Verify and sign in', handleLoginWithOtp)}
//
//       {otpSent && (
//         <Pressable style={styles.modeSwitch} onPress={() => switchMode('otp')}>
//           <Text style={g.linkText}>Use a different email</Text>
//         </Pressable>
//       )}
//     </>
//   );
//
//   const renderForgotMode = () => (
//     <>
//       <Text style={styles.recoveryText}>
//         Enter the email connected to your account. We will send you a
//         verification code so you can create a new password.
//       </Text>
//
//       {renderField('Email', renderEmailInput(!otpSent))}
//
//       {otpSent && renderOtpInput()}
//
//       {otpSent &&
//         renderField(
//           'New password',
//           <View style={g.inputWrapper}>
//             <View style={g.inputIcon}>
//               <Text style={g.inputIconText}>✱</Text>
//             </View>
//             <TextInput
//               value={newPassword}
//               onChangeText={setNewPassword}
//               placeholder="Create a new password"
//               placeholderTextColor={COLORS.placeholder}
//               secureTextEntry={!showPassword}
//               style={g.input}
//             />
//             <Pressable
//               style={styles.eyeButton}
//               onPress={() => setShowPassword(!showPassword)}>
//               <Text style={styles.eye}>
//                 {showPassword ? 'Hide' : 'Show'}
//               </Text>
//             </Pressable>
//           </View>,
//         )}
//
//       {renderMessages()}
//
//       {!otpSent
//         ? renderPrimaryButton('Send reset code', handleForgotPasswordOtp)
//         : renderPrimaryButton('Change password', handleResetPassword)}
//
//       <Pressable
//         style={styles.modeSwitch}
//         onPress={() => switchMode('password')}>
//         <Text style={g.linkText}>Back to sign in</Text>
//       </Pressable>
//     </>
//   );
//
//   const headings = {
//     password: {
//       title: 'Back to your\nservers.',
//       subtitle: 'Sign in to manage your deployments.',
//     },
//     otp: {
//       title: 'No password.\nJust a code.',
//       subtitle: 'We will send a one-time code to your email.',
//     },
//     forgot: {
//       title: "Let's get you\nback in.",
//       subtitle: 'Reset your password with a code sent to your email.',
//     },
//   };
//
//   const segThumbTranslate = segAnim.interpolate({
//     inputRange: [0, 1],
//     outputRange: [0, (width - 48 - 8) / 2],
//   });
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
//           {transform: [{translateY: floatBy(drift, 24)}]},
//         ]}
//       />
//       <Animated.View
//         style={[
//           styles.sandGlow,
//           {transform: [{translateY: floatBy(drift, -20)}]},
//         ]}
//       />
//
//       <KeyboardAvoidingView
//         style={styles.keyboard}
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
//         <ScrollView
//           showsVerticalScrollIndicator={false}
//           keyboardShouldPersistTaps="handled"
//           contentContainerStyle={[
//             g.scroll,
//             {
//               paddingTop: insets.top + 16,
//               paddingBottom: insets.bottom + 24,
//             },
//           ]}>
//           <Animated.View
//             style={[
//               styles.content,
//               {
//                 opacity: fadeAnim,
//                 transform: [{translateY: slideAnim}],
//               },
//             ]}>
//             {/* Top row */}
//             <View style={styles.topRow}>
//               <Pressable
//                 style={styles.backButton}
//                 onPress={() => navigation.goBack()}>
//                 <Text style={styles.backArrow}>‹</Text>
//               </Pressable>
//
//               <Brand size={32} />
//
//               <StatusChip label="online" />
//             </View>
//
//             <Text style={g.titleLight}>{headings[mode].title}</Text>
//             <Text style={[g.subtitleLight, styles.subtitle]}>
//               {headings[mode].subtitle}
//             </Text>
//
//             {/* Segmented control, hidden during recovery */}
//             {mode !== 'forgot' && (
//               <View style={styles.segmented}>
//                 <Animated.View
//                   style={[
//                     styles.segThumb,
//                     {transform: [{translateX: segThumbTranslate}]},
//                   ]}
//                 />
//                 <Pressable
//                   style={styles.segOption}
//                   onPress={() => switchMode('password')}>
//                   <Text
//                     style={[
//                       styles.segText,
//                       mode === 'password' && styles.segTextActive,
//                     ]}>
//                     Password
//                   </Text>
//                 </Pressable>
//                 <Pressable
//                   style={styles.segOption}
//                   onPress={() => switchMode('otp')}>
//                   <Text
//                     style={[
//                       styles.segText,
//                       mode === 'otp' && styles.segTextActive,
//                     ]}>
//                     Email code
//                   </Text>
//                 </Pressable>
//               </View>
//             )}
//
//             {/* Form, crossfaded on mode change */}
//             <Animated.View
//               style={{
//                 opacity: modeAnim,
//                 transform: [
//                   {
//                     translateY: modeAnim.interpolate({
//                       inputRange: [0, 1],
//                       outputRange: [10, 0],
//                     }),
//                   },
//                 ],
//               }}>
//               {mode === 'password' && renderPasswordMode()}
//               {mode === 'otp' && renderOtpMode()}
//               {mode === 'forgot' && renderForgotMode()}
//             </Animated.View>
//
//             {mode === 'password' && (
//               <View style={styles.signupRow}>
//                 <Text style={styles.signupText}>New to {APP_NAME}?</Text>
//                 <Pressable onPress={() => navigation.navigate('Register')}>
//                   <Text style={g.linkText}> Create an account</Text>
//                 </Pressable>
//               </View>
//             )}
//
//             <View style={styles.spacer} />
//
//             {/* Terminal footer */}
//             <View style={styles.terminalLine}>
//               <Text style={styles.terminalText}>
//                 $ {APP_NAME.toLowerCase()} --login
//               </Text>
//               <Animated.View
//                 style={[styles.terminalCursor, {opacity: cursorBlink}]}
//               />
//             </View>
//           </Animated.View>
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </View>
//   );
// };
//
// const styles = StyleSheet.create({
//   keyboard: {
//     flex: 1,
//   },
//
//   content: {
//     flex: 1,
//   },
//
//   tealGlow: {
//     position: 'absolute',
//     width: 300,
//     height: 300,
//     borderRadius: 170,
//     backgroundColor: COLORS.softTeal,
//     top: -140,
//     right: -100,
//     opacity: 0.8,
//   },
//
//   sandGlow: {
//     position: 'absolute',
//     width: 250,
//     height: 250,
//     borderRadius: 150,
//     backgroundColor: COLORS.sand,
//     bottom: -120,
//     left: -100,
//     opacity: 0.45,
//   },
//
//   topRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 30,
//   },
//
//   backButton: {
//     width: 42,
//     height: 42,
//     borderRadius: 14,
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.sandLine,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//
//   backArrow: {
//     fontSize: 24,
//     lineHeight: 26,
//     color: COLORS.teal,
//     marginTop: -2,
//   },
//
//   subtitle: {
//     marginBottom: 26,
//     maxWidth: 330,
//   },
//
//   segmented: {
//     flexDirection: 'row',
//     height: 52,
//     borderRadius: 18,
//     backgroundColor: COLORS.sandLine,
//     padding: 4,
//     marginBottom: 26,
//   },
//
//   segThumb: {
//     position: 'absolute',
//     top: 4,
//     left: 4,
//     width: (width - 48 - 8) / 2,
//     height: 44,
//     borderRadius: 14,
//     backgroundColor: COLORS.white,
//     shadowColor: COLORS.shadowWarm,
//     shadowOpacity: 0.12,
//     shadowRadius: 10,
//     shadowOffset: {width: 0, height: 4},
//     elevation: 3,
//   },
//
//   segOption: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//
//   segText: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: COLORS.mutedSand,
//   },
//
//   segTextActive: {
//     color: COLORS.teal,
//     fontWeight: '800',
//   },
//
//   fieldContainer: {
//     marginBottom: 18,
//   },
//
//   labelRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//
//   forgot: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: COLORS.teal,
//   },
//
//   otpInput: {
//     fontSize: 20,
//     letterSpacing: 8,
//     fontWeight: '800',
//   },
//
//   otpCount: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 8,
//     backgroundColor: COLORS.cream,
//   },
//
//   otpCountText: {
//     fontSize: 10,
//     fontWeight: '800',
//     color: COLORS.mutedSand,
//   },
//
//   eyeButton: {
//     paddingLeft: 10,
//     paddingVertical: 8,
//   },
//
//   eye: {
//     fontSize: 12,
//     fontWeight: '800',
//     color: COLORS.teal,
//   },
//
//   recoveryText: {
//     fontSize: 14,
//     lineHeight: 21,
//     color: COLORS.muted,
//     marginBottom: 22,
//   },
//
//   primaryButton: {
//     height: 60,
//     borderRadius: 20,
//     backgroundColor: COLORS.teal,
//     alignItems: 'center',
//     justifyContent: 'center',
//     shadowColor: COLORS.tealDark,
//     shadowOpacity: 0.3,
//     shadowRadius: 18,
//     shadowOffset: {width: 0, height: 9},
//     elevation: 6,
//     marginTop: 6,
//   },
//
//   primaryButtonText: {
//     color: COLORS.cream,
//     fontSize: 15,
//     fontWeight: '800',
//   },
//
//   arrowTile: {
//     position: 'absolute',
//     right: 9,
//     width: 42,
//     height: 42,
//     borderRadius: 15,
//     backgroundColor: COLORS.softTeal,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//
//   arrow: {
//     fontSize: 19,
//     color: COLORS.teal,
//     fontWeight: '600',
//   },
//
//   modeSwitch: {
//     alignSelf: 'center',
//     paddingVertical: 18,
//   },
//
//   messageBox: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     paddingHorizontal: 14,
//     paddingVertical: 12,
//     borderRadius: 14,
//     marginBottom: 16,
//   },
//
//   successBox: {backgroundColor: COLORS.softTeal},
//   errorBox: {backgroundColor: COLORS.errorBg},
//
//   messageDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//   },
//
//   successDot: {backgroundColor: COLORS.teal},
//   errorDot: {backgroundColor: COLORS.error},
//
//   messageText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 17,
//   },
//
//   successText: {color: COLORS.tealDark},
//   errorText: {color: COLORS.errorText},
//
//   signupRow: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 26,
//   },
//
//   signupText: {
//     fontSize: 13,
//     color: COLORS.mutedSand,
//   },
//
//   spacer: {
//     flex: 1,
//     minHeight: 24,
//   },
//
//   terminalLine: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'center',
//     gap: 6,
//   },
//
//   terminalText: {
//     fontSize: 12,
//     letterSpacing: 0.5,
//     color: COLORS.mutedSand,
//   },
//
//   terminalCursor: {
//     width: 7,
//     height: 14,
//     borderRadius: 2,
//     backgroundColor: COLORS.teal,
//   },
// });
//
// export default LoginScreen;


import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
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
import APP_NAME from '../constants';

import {
  loginWithOtp,
  loginWithPassword,
  resetPassword,
  sendForgotPasswordOtp,
  sendLoginOtp,
} from '../services/auth.api';
import {saveSession} from '../storage/appStorage';

const {width} = Dimensions.get('window');

// Card has 20px outer margin + 20px inner padding on each side.
const SEG_WIDTH = width - 80;
const SEG_THUMB = (SEG_WIDTH - 8) / 2;

type Props = {
  navigation: any;
};

type Mode = 'password' | 'otp' | 'forgot';

const LoginScreen = ({navigation}: Props) => {
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<Mode>('password');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [focused, setFocused] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(26)).current;
  const modeAnim = useRef(new Animated.Value(1)).current;
  const segAnim = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const cursorBlink = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 15,
        stiffness: 100,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(cursorBlink, {
          toValue: 0,
          duration: 80,
          delay: 480,
          useNativeDriver: true,
        }),
        Animated.timing(cursorBlink, {
          toValue: 1,
          duration: 80,
          delay: 480,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [cursorBlink, drift, fadeAnim, slideAnim]);

  const clearMessages = () => {
    setError('');
    setMessage('');
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.spring(buttonScale, {
        toValue: 0.97,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const getDeviceId = () => {
    return 'android-device';
  };

  /* Focus helpers: highlight the active field with a teal border */
  const focusProps = (name: string) => ({
    onFocus: () => setFocused(name),
    onBlur: () => setFocused(current => (current === name ? null : current)),
  });

  const wrapperStyle = (name: string) => [
    g.inputWrapper,
    focused === name && g.inputWrapperFocused,
  ];

  /* =========================================================
     PASSWORD LOGIN
     ========================================================= */

  const handlePasswordLogin = async () => {
    clearMessages();

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    try {
      setLoading(true);

      await loginWithPassword(email.trim(), password, getDeviceId());

      setMessage('Signed in successfully.');

      // Persist the session, then hand over to the setup flow,
      // which decides between install and terminal on its own.
      await saveSession({
        email: email.trim(),
        deviceId: getDeviceId(),
        signedInAt: new Date().toISOString(),
      });

      navigation.reset({index: 0, routes: [{name: 'Setup'}]});
    } catch (err: any) {
      setError(
        err?.message || 'Unable to sign in. Please check your details.',
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     SEND LOGIN OTP
     ========================================================= */

  const handleSendLoginOtp = async () => {
    clearMessages();

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    try {
      setLoading(true);

      await sendLoginOtp(email.trim());

      setOtpSent(true);
      setMessage('A verification code has been sent to your email.');
    } catch (err: any) {
      setError(err?.message || 'Unable to send the verification code.');
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     LOGIN WITH OTP
     ========================================================= */

  const handleLoginWithOtp = async () => {
    clearMessages();

    if (!email.trim() || !otp.trim()) {
      setError('Please enter your email and verification code.');
      return;
    }

    try {
      setLoading(true);

      await loginWithOtp(email.trim(), otp.trim(), getDeviceId());

      setMessage('Signed in successfully.');

      await saveSession({
        email: email.trim(),
        deviceId: getDeviceId(),
        signedInAt: new Date().toISOString(),
      });

      navigation.reset({index: 0, routes: [{name: 'Setup'}]});
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     FORGOT PASSWORD - SEND OTP
     ========================================================= */

  const handleForgotPasswordOtp = async () => {
    clearMessages();

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    try {
      setLoading(true);

      await sendForgotPasswordOtp(email.trim());

      setOtpSent(true);
      setMessage('A password reset code has been sent to your email.');
    } catch (err: any) {
      setError(err?.message || 'Unable to send the password reset code.');
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     RESET PASSWORD
     ========================================================= */

  const handleResetPassword = async () => {
    clearMessages();

    if (!email.trim() || !otp.trim() || !newPassword) {
      setError('Please complete all the fields.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Your new password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);

      await resetPassword(email.trim(), otp.trim(), newPassword);

      setMessage('Password changed successfully.');

      setMode('password');
      setOtpSent(false);
      setOtp('');
      setNewPassword('');
    } catch (err: any) {
      setError(err?.message || 'Unable to reset your password.');
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     SWITCH MODES
     ========================================================= */

  const switchMode = (newMode: Mode) => {
    clearMessages();

    setMode(newMode);
    setOtp('');
    setOtpSent(false);

    modeAnim.setValue(0);
    Animated.timing(modeAnim, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    if (newMode === 'password' || newMode === 'otp') {
      Animated.spring(segAnim, {
        toValue: newMode === 'otp' ? 1 : 0,
        damping: 16,
        stiffness: 160,
        useNativeDriver: true,
      }).start();
    }
  };

  /* =========================================================
     SHARED PIECES
     ========================================================= */

  const renderField = (
    label: string,
    input: React.ReactNode,
    labelRight?: React.ReactNode,
  ) => (
    <View style={styles.fieldContainer}>
      <View style={styles.labelRow}>
        <Text style={g.label}>{label}</Text>
        {labelRight}
      </View>
      {input}
    </View>
  );

  const renderEmailInput = (editable: boolean = true) => (
    <View style={wrapperStyle('email')}>
      <View style={g.inputIcon}>
        <Text style={g.inputIconText}>@</Text>
      </View>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        placeholderTextColor={COLORS.placeholder}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={editable}
        style={[g.input, !editable && styles.inputDisabled]}
        {...focusProps('email')}
      />
    </View>
  );

  const renderPasswordInput = (
    name: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
  ) => (
    <View style={wrapperStyle(name)}>
      <View style={g.inputIcon}>
        <Text style={g.inputIconText}>✱</Text>
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholder}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        style={g.input}
        {...focusProps(name)}
      />
      <Pressable
        style={styles.eyeButton}
        hitSlop={8}
        onPress={() => setShowPassword(!showPassword)}>
        <Text style={styles.eye}>{showPassword ? 'Hide' : 'Show'}</Text>
      </Pressable>
    </View>
  );

  const renderOtpInput = () =>
    renderField(
      'Verification code',
      <View style={wrapperStyle('otp')}>
        <View style={g.inputIcon}>
          <Text style={g.inputIconText}>#</Text>
        </View>
        <TextInput
          value={otp}
          onChangeText={value => {
            setOtp(value.replace(/\D/g, '').slice(0, 6));
          }}
          placeholder="••••••"
          placeholderTextColor={COLORS.placeholder}
          keyboardType="number-pad"
          maxLength={6}
          style={[g.input, styles.otpInput]}
          {...focusProps('otp')}
        />
        <View style={styles.otpCount}>
          <Text style={styles.otpCountText}>{otp.length}/6</Text>
        </View>
      </View>,
    );

  const renderMessages = () => {
    if (!error && !message) {
      return null;
    }

    return (
      <View
        style={[styles.messageBox, error ? styles.errorBox : styles.successBox]}>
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
    );
  };

  const renderPrimaryButton = (text: string, onPress: () => void) => (
    <Animated.View style={{transform: [{scale: buttonScale}]}}>
      <Pressable
        style={[styles.primaryButton, loading && styles.primaryButtonBusy]}
        onPress={() => {
          animateButton();
          onPress();
        }}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Text style={styles.primaryButtonText}>{text}</Text>
            <View style={styles.arrowTile}>
              <Text style={styles.arrow}>→</Text>
            </View>
          </>
        )}
      </Pressable>
    </Animated.View>
  );

  /* =========================================================
     MODES
     ========================================================= */

  const renderPasswordMode = () => (
    <>
      {renderField('Email', renderEmailInput())}

      {renderField(
        'Password',
        renderPasswordInput(
          'password',
          password,
          setPassword,
          'Enter your password',
        ),
        <Pressable hitSlop={8} onPress={() => switchMode('forgot')}>
          <Text style={styles.forgot}>Forgot password?</Text>
        </Pressable>,
      )}

      {renderMessages()}

      {renderPrimaryButton('Sign in', handlePasswordLogin)}
    </>
  );

  const renderOtpMode = () => (
    <>
      {renderField('Email', renderEmailInput(!otpSent))}

      {otpSent && renderOtpInput()}

      {renderMessages()}

      {!otpSent
        ? renderPrimaryButton('Send verification code', handleSendLoginOtp)
        : renderPrimaryButton('Verify and sign in', handleLoginWithOtp)}

      {otpSent && (
        <Pressable style={styles.modeSwitch} onPress={() => switchMode('otp')}>
          <Text style={g.linkText}>Use a different email</Text>
        </Pressable>
      )}
    </>
  );

  const renderForgotMode = () => (
    <>
      <Text style={styles.recoveryText}>
        Enter the email connected to your account. We will send you a
        verification code so you can create a new password.
      </Text>

      {renderField('Email', renderEmailInput(!otpSent))}

      {otpSent && renderOtpInput()}

      {otpSent &&
        renderField(
          'New password',
          renderPasswordInput(
            'newPassword',
            newPassword,
            setNewPassword,
            'Create a new password',
          ),
        )}

      {renderMessages()}

      {!otpSent
        ? renderPrimaryButton('Send reset code', handleForgotPasswordOtp)
        : renderPrimaryButton('Change password', handleResetPassword)}

      <Pressable
        style={styles.modeSwitch}
        onPress={() => switchMode('password')}>
        <Text style={g.linkText}>Back to sign in</Text>
      </Pressable>
    </>
  );

  const headings = {
    password: {
      title: 'Back to your\nservers.',
      subtitle: 'Sign in to manage your deployments.',
    },
    otp: {
      title: 'No password.\nJust a code.',
      subtitle: 'We will send a one-time code to your email.',
    },
    forgot: {
      title: "Let's get you\nback in.",
      subtitle: 'Reset your password with a code sent to your email.',
    },
  };

  const segThumbTranslate = segAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, SEG_THUMB],
  });

  const floatBy = (value: Animated.Value, distance: number) =>
    value.interpolate({
      inputRange: [0, 1],
      outputRange: [0, distance],
    });

  const entrance = {
    opacity: fadeAnim,
    transform: [{translateY: slideAnim}],
  };

  return (
    <View style={g.screenLight}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.teal}
        translucent={false}
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <KeyboardScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}>
          {/* ---------- Teal header ---------- */}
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

            <Animated.View style={entrance}>
              <View style={styles.topRow}>
                <Pressable
                  style={styles.backButton}
                  onPress={() => navigation.goBack()}>
                  <Text style={styles.backArrow}>‹</Text>
                </Pressable>

                <View style={styles.brandPill}>
                  <Brand size={28} />
                </View>

                <StatusChip label="online" />
              </View>

              <Text style={g.titleDark}>{headings[mode].title}</Text>
              <Text style={[g.subtitleDark, styles.subtitle]}>
                {headings[mode].subtitle}
              </Text>

              {/* Terminal prompt: the one signature detail */}
              <View style={styles.terminalPill}>
                <Text style={styles.terminalText}>
                  $ {APP_NAME.toLowerCase()} --login
                </Text>
                <Animated.View
                  style={[styles.terminalCursor, {opacity: cursorBlink}]}
                />
              </View>
            </Animated.View>
          </View>

          {/* ---------- White form card ---------- */}
          <Animated.View style={[styles.card, entrance]}>
            {mode !== 'forgot' && (
              <View style={styles.segmented}>
                <Animated.View
                  style={[
                    styles.segThumb,
                    {transform: [{translateX: segThumbTranslate}]},
                  ]}
                />
                <Pressable
                  style={styles.segOption}
                  onPress={() => switchMode('password')}>
                  <Text
                    style={[
                      styles.segText,
                      mode === 'password' && styles.segTextActive,
                    ]}>
                    Password
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.segOption}
                  onPress={() => switchMode('otp')}>
                  <Text
                    style={[
                      styles.segText,
                      mode === 'otp' && styles.segTextActive,
                    ]}>
                    Email code
                  </Text>
                </Pressable>
              </View>
            )}

            <Animated.View
              style={{
                opacity: modeAnim,
                transform: [
                  {
                    translateY: modeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              }}>
              {mode === 'password' && renderPasswordMode()}
              {mode === 'otp' && renderOtpMode()}
              {mode === 'forgot' && renderForgotMode()}
            </Animated.View>
          </Animated.View>

          {mode === 'password' && (
            <View style={[styles.signupRow, {paddingBottom: insets.bottom + 24}]}>
              <Text style={styles.signupText}>New to {APP_NAME}?</Text>
              <Pressable onPress={() => navigation.navigate('Register')}>
                <Text style={g.linkText}> Create an account</Text>
              </Pressable>
            </View>
          )}
        </KeyboardScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
  },

  /* Header */

  header: {
    backgroundColor: COLORS.teal,
    paddingHorizontal: 24,
    paddingBottom: 68,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },

  ringLarge: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.14)',
    top: -110,
    right: -90,
  },

  discSmall: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(194,222,220,0.12)',
    bottom: -50,
    left: -60,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backArrow: {
    fontSize: 24,
    lineHeight: 26,
    color: COLORS.white,
    marginTop: -2,
  },

  // Keeps the Brand legible on teal even if it was designed for light screens.
  brandPill: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  subtitle: {
    maxWidth: 330,
  },

  terminalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(11,76,89,0.55)',
  },

  terminalText: {
    fontSize: 12,
    letterSpacing: 0.4,
    color: COLORS.tealTextOnDark,
    fontFamily: 'monospace',
  },

  terminalCursor: {
    width: 7,
    height: 14,
    borderRadius: 2,
    backgroundColor: COLORS.softTeal,
  },

  /* Card */

  card: {
    marginTop: -40,
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 28,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line,
    shadowColor: COLORS.shadowTeal,
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: {width: 0, height: 12},
    elevation: 8,
  },

  /* Segmented control */

  segmented: {
    flexDirection: 'row',
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.mist,
    padding: 4,
    marginBottom: 22,
  },

  segThumb: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: SEG_THUMB,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.shadowTeal,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
    elevation: 2,
  },

  segOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
  },

  segTextActive: {
    color: COLORS.teal,
    fontWeight: '800',
  },

  /* Fields */

  fieldContainer: {
    marginBottom: 16,
  },

  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  forgot: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.teal,
  },

  inputDisabled: {
    color: COLORS.muted,
  },

  otpInput: {
    fontSize: 20,
    letterSpacing: 8,
    fontWeight: '800',
  },

  otpCount: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.mist,
  },

  otpCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.teal,
  },

  eyeButton: {
    paddingLeft: 10,
    paddingVertical: 8,
  },

  eye: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.teal,
  },

  recoveryText: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.muted,
    marginBottom: 20,
  },

  /* Button */

  primaryButton: {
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
    marginTop: 6,
  },

  primaryButtonBusy: {
    opacity: 0.85,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },

  arrowTile: {
    position: 'absolute',
    right: 8,
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrow: {
    fontSize: 19,
    color: COLORS.white,
    fontWeight: '600',
  },

  modeSwitch: {
    alignSelf: 'center',
    paddingVertical: 16,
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

  /* Footer */

  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },

  signupText: {
    fontSize: 13,
    color: COLORS.muted,
  },
});

export default LoginScreen;
