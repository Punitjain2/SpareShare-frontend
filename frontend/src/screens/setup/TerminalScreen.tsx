// // // // import React, {useEffect, useRef, useState} from 'react';
// // // // import {
// // // //   Animated,
// // // //   Pressable,
// // // //   StyleSheet,
// // // //   Text,
// // // //   TextInput,
// // // //   TouchableOpacity,
// // // //   View,
// // // // } from 'react-native';
// // // // import {COLORS, g} from '../../theme';
// // // // import {BlinkDot, PrimaryButton} from '../../components/ui';
// // // // import TerminalView from '../../TerminalView';
// // // //
// // // // /* ============================================================
// // // //    Step 4 / Terminal
// // // //
// // // //    Dark teal console that matches the landing screen. All pty
// // // //    traffic goes through writeTerminal from the hook.
// // // //    ============================================================ */
// // // //
// // // // const QUICK_COMMANDS = ['apt update', 'apt install python3', 'ls -la', 'uname -a'];
// // // //
// // // // type Props = {
// // // //   terminalRunning: boolean;
// // // //   terminalOutput: string;
// // // //   linuxReady: boolean;
// // // //   onStart: () => void;
// // // //   onStop: () => void;
// // // //   writeTerminal: (input: string) => Promise<void>;
// // // //   onBack: () => void;
// // // // };
// // // //
// // // // const TerminalScreen = ({
// // // //   terminalRunning,
// // // //   terminalOutput,
// // // //   linuxReady,
// // // //   onStart,
// // // //   onStop,
// // // //   writeTerminal,
// // // //   onBack,
// // // // }: Props) => {
// // // //   const [command, setCommand] = useState('');
// // // //   const inputRef = useRef<TextInput>(null);
// // // //
// // // //   const cursorBlink = useRef(new Animated.Value(1)).current;
// // // //
// // // //   useEffect(() => {
// // // //     Animated.loop(
// // // //       Animated.sequence([
// // // //         Animated.timing(cursorBlink, {
// // // //           toValue: 0,
// // // //           duration: 80,
// // // //           delay: 480,
// // // //           useNativeDriver: true,
// // // //         }),
// // // //         Animated.timing(cursorBlink, {
// // // //           toValue: 1,
// // // //           duration: 80,
// // // //           delay: 480,
// // // //           useNativeDriver: true,
// // // //         }),
// // // //       ]),
// // // //     ).start();
// // // //   }, [cursorBlink]);
// // // //
// // // //   const sendCommand = async () => {
// // // //     if (!terminalRunning || !command.trim()) {
// // // //       return;
// // // //     }
// // // //
// // // //     const next = command;
// // // //     setCommand('');
// // // //
// // // //     await writeTerminal(`${next}\n`);
// // // //
// // // //     inputRef.current?.focus();
// // // //   };
// // // //
// // // //   return (
// // // //     <View>
// // // //       <Text style={g.titleLight}>Your pocket{'\n'}terminal.</Text>
// // // //       <Text style={g.subtitleLight}>
// // // //         A real Debian shell, running on this phone.
// // // //       </Text>
// // // //
// // // //       {/* Console */}
// // // //       <View style={styles.console}>
// // // //         <View style={styles.consoleTop}>
// // // //           <View style={styles.consoleDots}>
// // // //             <View style={[styles.consoleDot, {backgroundColor: COLORS.sand}]} />
// // // //             <View
// // // //               style={[styles.consoleDot, {backgroundColor: COLORS.cream}]}
// // // //             />
// // // //             <View
// // // //               style={[styles.consoleDot, {backgroundColor: COLORS.softTeal}]}
// // // //             />
// // // //           </View>
// // // //
// // // //           <Text style={styles.consoleTitle}>debian · bash</Text>
// // // //
// // // //           <View
// // // //             style={[
// // // //               styles.consoleBadge,
// // // //               terminalRunning
// // // //                 ? styles.consoleBadgeOn
// // // //                 : styles.consoleBadgeOff,
// // // //             ]}>
// // // //             {terminalRunning && <BlinkDot color={COLORS.tealDark} size={5} />}
// // // //             <Text
// // // //               style={[
// // // //                 styles.consoleBadgeText,
// // // //                 terminalRunning && styles.consoleBadgeTextOn,
// // // //               ]}>
// // // //               {terminalRunning ? 'running' : 'stopped'}
// // // //             </Text>
// // // //           </View>
// // // //         </View>
// // // //
// // // //         {!terminalRunning && (
// // // //           <View style={styles.startPanel}>
// // // //             <Animated.View style={{opacity: cursorBlink}}>
// // // //               <View style={styles.startCursor} />
// // // //             </Animated.View>
// // // //             <Text style={styles.startTitle}>Ready when you are</Text>
// // // //             <Text style={styles.startText}>
// // // //               Start the shell to begin running commands.
// // // //             </Text>
// // // //             <PrimaryButton
// // // //               label="Start terminal"
// // // //               onPress={onStart}
// // // //               variant="cream"
// // // //               disabled={!linuxReady}
// // // //             />
// // // //           </View>
// // // //         )}
// // // //
// // // //         <TerminalView
// // // //           output={terminalOutput}
// // // //           onInput={async (input: string) => {
// // // //             if (!terminalRunning) {
// // // //               return;
// // // //             }
// // // //             await writeTerminal(input);
// // // //           }}
// // // //         />
// // // //
// // // //         {/* Command row */}
// // // //         <View style={styles.commandRow}>
// // // //           <Text style={styles.commandPrompt}>$</Text>
// // // //           <TextInput
// // // //             ref={inputRef}
// // // //             style={styles.commandInput}
// // // //             value={command}
// // // //             onChangeText={setCommand}
// // // //             placeholder="Type a command..."
// // // //             placeholderTextColor={COLORS.tealTextOnDark}
// // // //             editable={terminalRunning}
// // // //             autoCapitalize="none"
// // // //             autoCorrect={false}
// // // //             onSubmitEditing={sendCommand}
// // // //             returnKeyType="send"
// // // //           />
// // // //           <TouchableOpacity
// // // //             style={[styles.runButton, !terminalRunning && styles.disabled]}
// // // //             disabled={!terminalRunning}
// // // //             onPress={sendCommand}>
// // // //             <Text style={styles.runButtonText}>Run</Text>
// // // //           </TouchableOpacity>
// // // //         </View>
// // // //
// // // //         {/* Controls */}
// // // //         <View style={styles.controls}>
// // // //           <TouchableOpacity
// // // //             style={[styles.control, !terminalRunning && styles.disabled]}
// // // //             disabled={!terminalRunning}
// // // //             onPress={() => writeTerminal('\u0003')}>
// // // //             <Text style={styles.controlText}>Ctrl + C</Text>
// // // //           </TouchableOpacity>
// // // //           <TouchableOpacity
// // // //             style={[styles.control, !terminalRunning && styles.disabled]}
// // // //             disabled={!terminalRunning}
// // // //             onPress={() => writeTerminal('\u0004')}>
// // // //             <Text style={styles.controlText}>Ctrl + D</Text>
// // // //           </TouchableOpacity>
// // // //           <TouchableOpacity
// // // //             style={[styles.control, !terminalRunning && styles.disabled]}
// // // //             disabled={!terminalRunning}
// // // //             onPress={onStop}>
// // // //             <Text style={styles.controlText}>Stop</Text>
// // // //           </TouchableOpacity>
// // // //         </View>
// // // //       </View>
// // // //
// // // //       {/* Quick commands */}
// // // //       <View style={g.card}>
// // // //         <Text style={g.cardTitle}>Try these first</Text>
// // // //         <Text style={g.cardSubtitle}>
// // // //           Tap one to drop it into the command line.
// // // //         </Text>
// // // //
// // // //         <View style={styles.quickWrap}>
// // // //           {QUICK_COMMANDS.map(item => (
// // // //             <Pressable
// // // //               key={item}
// // // //               style={styles.quickChip}
// // // //               onPress={() => {
// // // //                 setCommand(item);
// // // //                 inputRef.current?.focus();
// // // //               }}>
// // // //               <Text style={styles.quickChipText}>{item}</Text>
// // // //             </Pressable>
// // // //           ))}
// // // //         </View>
// // // //
// // // //         <Text style={g.footerNote}>
// // // //           Package installs need internet access and free storage.
// // // //         </Text>
// // // //       </View>
// // // //
// // // //       <Pressable style={styles.textLink} onPress={onBack}>
// // // //         <Text style={styles.textLinkText}>Back to setup</Text>
// // // //       </Pressable>
// // // //     </View>
// // // //   );
// // // // };
// // // //
// // // // const styles = StyleSheet.create({
// // // //   console: {
// // // //     backgroundColor: COLORS.tealDark,
// // // //     borderRadius: 22,
// // // //     padding: 13,
// // // //     marginTop: 22,
// // // //     marginBottom: 16,
// // // //     shadowColor: COLORS.shadowDark,
// // // //     shadowOpacity: 0.35,
// // // //     shadowRadius: 24,
// // // //     shadowOffset: {width: 0, height: 14},
// // // //     elevation: 10,
// // // //   },
// // // //
// // // //   consoleTop: {
// // // //     flexDirection: 'row',
// // // //     alignItems: 'center',
// // // //     gap: 9,
// // // //     paddingHorizontal: 5,
// // // //     paddingBottom: 12,
// // // //   },
// // // //
// // // //   consoleDots: {
// // // //     flexDirection: 'row',
// // // //     gap: 5,
// // // //   },
// // // //
// // // //   consoleDot: {
// // // //     width: 8,
// // // //     height: 8,
// // // //     borderRadius: 4,
// // // //     opacity: 0.85,
// // // //   },
// // // //
// // // //   consoleTitle: {
// // // //     flex: 1,
// // // //     fontSize: 11,
// // // //     fontWeight: '700',
// // // //     color: COLORS.tealTextOnDark,
// // // //   },
// // // //
// // // //   consoleBadge: {
// // // //     flexDirection: 'row',
// // // //     alignItems: 'center',
// // // //     gap: 5,
// // // //     paddingHorizontal: 9,
// // // //     paddingVertical: 5,
// // // //     borderRadius: 9,
// // // //   },
// // // //
// // // //   consoleBadgeOn: {
// // // //     backgroundColor: COLORS.softTeal,
// // // //   },
// // // //
// // // //   consoleBadgeOff: {
// // // //     backgroundColor: COLORS.tealDeep,
// // // //   },
// // // //
// // // //   consoleBadgeText: {
// // // //     fontSize: 9,
// // // //     fontWeight: '800',
// // // //     color: COLORS.tealTextOnDark,
// // // //   },
// // // //
// // // //   consoleBadgeTextOn: {
// // // //     color: COLORS.tealDark,
// // // //   },
// // // //
// // // //   startPanel: {
// // // //     backgroundColor: COLORS.tealDeep,
// // // //     borderRadius: 16,
// // // //     padding: 18,
// // // //     alignItems: 'center',
// // // //     marginBottom: 12,
// // // //   },
// // // //
// // // //   startCursor: {
// // // //     width: 9,
// // // //     height: 18,
// // // //     borderRadius: 2,
// // // //     backgroundColor: COLORS.cream,
// // // //     marginBottom: 10,
// // // //   },
// // // //
// // // //   startTitle: {
// // // //     fontSize: 16,
// // // //     fontWeight: '800',
// // // //     color: COLORS.cream,
// // // //   },
// // // //
// // // //   startText: {
// // // //     fontSize: 12,
// // // //     lineHeight: 18,
// // // //     color: COLORS.tealTextSoft,
// // // //     textAlign: 'center',
// // // //     marginTop: 6,
// // // //     marginBottom: 14,
// // // //   },
// // // //
// // // //   commandRow: {
// // // //     flexDirection: 'row',
// // // //     alignItems: 'center',
// // // //     backgroundColor: COLORS.tealDeep,
// // // //     borderRadius: 13,
// // // //     paddingLeft: 12,
// // // //     marginTop: 12,
// // // //   },
// // // //
// // // //   commandPrompt: {
// // // //     fontFamily: 'monospace',
// // // //     fontSize: 16,
// // // //     color: COLORS.softTeal,
// // // //     marginRight: 8,
// // // //   },
// // // //
// // // //   commandInput: {
// // // //     flex: 1,
// // // //     minWidth: 0,
// // // //     fontFamily: 'monospace',
// // // //     fontSize: 12,
// // // //     color: COLORS.cream,
// // // //     paddingVertical: 12,
// // // //   },
// // // //
// // // //   runButton: {
// // // //     backgroundColor: COLORS.cream,
// // // //     paddingHorizontal: 15,
// // // //     paddingVertical: 10,
// // // //     borderRadius: 10,
// // // //     margin: 4,
// // // //   },
// // // //
// // // //   runButtonText: {
// // // //     fontSize: 12,
// // // //     fontWeight: '800',
// // // //     color: COLORS.tealDark,
// // // //   },
// // // //
// // // //   controls: {
// // // //     flexDirection: 'row',
// // // //     flexWrap: 'wrap',
// // // //     gap: 7,
// // // //     marginTop: 10,
// // // //   },
// // // //
// // // //   control: {
// // // //     backgroundColor: COLORS.tealDeep,
// // // //     paddingHorizontal: 11,
// // // //     paddingVertical: 9,
// // // //     borderRadius: 10,
// // // //   },
// // // //
// // // //   controlText: {
// // // //     fontSize: 10,
// // // //     fontWeight: '700',
// // // //     color: COLORS.softTeal,
// // // //   },
// // // //
// // // //   disabled: {
// // // //     opacity: 0.45,
// // // //   },
// // // //
// // // //   quickWrap: {
// // // //     flexDirection: 'row',
// // // //     flexWrap: 'wrap',
// // // //     gap: 8,
// // // //     marginTop: 12,
// // // //   },
// // // //
// // // //   quickChip: {
// // // //     backgroundColor: COLORS.creamSoft,
// // // //     borderWidth: 1,
// // // //     borderColor: COLORS.sandLine,
// // // //     paddingHorizontal: 12,
// // // //     paddingVertical: 9,
// // // //     borderRadius: 11,
// // // //   },
// // // //
// // // //   quickChipText: {
// // // //     fontFamily: 'monospace',
// // // //     fontSize: 11,
// // // //     color: COLORS.teal,
// // // //   },
// // // //
// // // //   textLink: {
// // // //     alignItems: 'center',
// // // //     paddingVertical: 10,
// // // //   },
// // // //
// // // //   textLinkText: {
// // // //     fontSize: 12,
// // // //     fontWeight: '700',
// // // //     color: COLORS.mutedSand,
// // // //   },
// // // // });
// // // //
// // // // export default TerminalScreen;
// // //
// // // import React, {useRef, useState} from 'react';
// // // import {
// // //   Animated,
// // //   Pressable,
// // //   ScrollView,
// // //   StyleSheet,
// // //   Text,
// // //   TextInput,
// // //   TouchableOpacity,
// // //   View,
// // // } from 'react-native';
// // // import {COLORS} from '../../theme';
// // // import {BlinkDot, PrimaryButton} from '../../components/ui';
// // //
// // // /* ============================================================
// // //    Step 4 / Terminal
// // //
// // //    Full height console. The output pane owns most of the screen
// // //    and scrolls on its own. New output keeps the view pinned to
// // //    the bottom unless the user has scrolled up to read, in which
// // //    case a small Latest chip brings them back.
// // //
// // //    All pty traffic still goes through writeTerminal from the
// // //    hook. Nothing about the native bridge changed.
// // //    ============================================================ */
// // //
// // // const QUICK_COMMANDS = [
// // //   'ls -la',
// // //   'uname -a',
// // //   'apt update',
// // //   'apt install python3',
// // //   'df -h',
// // //   'free -m',
// // // ];
// // //
// // // /* How close to the bottom still counts as pinned, in px */
// // // const PIN_THRESHOLD = 48;
// // //
// // // type Props = {
// // //   terminalRunning: boolean;
// // //   terminalOutput: string;
// // //   linuxReady: boolean;
// // //   onStart: () => void;
// // //   onStop: () => void;
// // //   writeTerminal: (input: string) => Promise<void>;
// // //   onBack: () => void;
// // // };
// // //
// // // const TerminalScreen = ({
// // //   terminalRunning,
// // //   terminalOutput,
// // //   linuxReady,
// // //   onStart,
// // //   onStop,
// // //   writeTerminal,
// // //   onBack,
// // // }: Props) => {
// // //   const [command, setCommand] = useState('');
// // //   const inputRef = useRef<TextInput>(null);
// // //
// // //   const scrollRef = useRef<ScrollView>(null);
// // //   const pinnedRef = useRef(true);
// // //   const [pinned, setPinned] = useState(true);
// // //
// // //   const cursorBlink = useRef(new Animated.Value(1)).current;
// // //
// // //   React.useEffect(() => {
// // //     Animated.loop(
// // //       Animated.sequence([
// // //         Animated.timing(cursorBlink, {
// // //           toValue: 0,
// // //           duration: 80,
// // //           delay: 480,
// // //           useNativeDriver: true,
// // //         }),
// // //         Animated.timing(cursorBlink, {
// // //           toValue: 1,
// // //           duration: 80,
// // //           delay: 480,
// // //           useNativeDriver: true,
// // //         }),
// // //       ]),
// // //     ).start();
// // //   }, [cursorBlink]);
// // //
// // //   const scrollToLatest = (animated: boolean) => {
// // //     pinnedRef.current = true;
// // //     setPinned(true);
// // //     scrollRef.current?.scrollToEnd({animated});
// // //   };
// // //
// // //   const handleScroll = (event: any) => {
// // //     const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
// // //     const distanceFromBottom =
// // //       contentSize.height - layoutMeasurement.height - contentOffset.y;
// // //     const nowPinned = distanceFromBottom < PIN_THRESHOLD;
// // //
// // //     if (nowPinned !== pinnedRef.current) {
// // //       pinnedRef.current = nowPinned;
// // //       setPinned(nowPinned);
// // //     }
// // //   };
// // //
// // //   const sendCommand = async () => {
// // //     if (!terminalRunning) {
// // //       return;
// // //     }
// // //
// // //     /* An empty send acts as a plain Enter, which shell prompts
// // //        sometimes need */
// // //     const next = command.trim();
// // //     setCommand('');
// // //
// // //     await writeTerminal(next.length > 0 ? `${next}\n` : '\n');
// // //
// // //     scrollToLatest(true);
// // //     inputRef.current?.focus();
// // //   };
// // //
// // //   const sendControl = async (char: string) => {
// // //     if (!terminalRunning) {
// // //       return;
// // //     }
// // //     await writeTerminal(char);
// // //     scrollToLatest(true);
// // //   };
// // //
// // //   return (
// // //     <View style={styles.root}>
// // //       {/* Compact header */}
// // //       <View style={styles.header}>
// // //         <Pressable style={styles.backLink} onPress={onBack} hitSlop={10}>
// // //           <Text style={styles.backLinkText}>{'\u2039'} Setup</Text>
// // //         </Pressable>
// // //
// // //         <Text style={styles.headerTitle}>Terminal</Text>
// // //
// // //         <View
// // //           style={[
// // //             styles.badge,
// // //             terminalRunning ? styles.badgeOn : styles.badgeOff,
// // //           ]}>
// // //           {terminalRunning && <BlinkDot color={COLORS.tealDark} size={5} />}
// // //           <Text
// // //             style={[
// // //               styles.badgeText,
// // //               terminalRunning && styles.badgeTextOn,
// // //             ]}>
// // //             {terminalRunning ? 'running' : 'stopped'}
// // //           </Text>
// // //         </View>
// // //       </View>
// // //
// // //       {/* Console fills everything below the header */}
// // //       <View style={styles.console}>
// // //         <View style={styles.consoleTop}>
// // //           <View style={styles.consoleDots}>
// // //             <View style={[styles.consoleDot, {backgroundColor: COLORS.sand}]} />
// // //             <View
// // //               style={[styles.consoleDot, {backgroundColor: COLORS.cream}]}
// // //             />
// // //             <View
// // //               style={[styles.consoleDot, {backgroundColor: COLORS.softTeal}]}
// // //             />
// // //           </View>
// // //           <Text style={styles.consoleTitle}>debian {'\u00b7'} bash</Text>
// // //         </View>
// // //
// // //         {/* Output pane */}
// // //         <View style={styles.outputWrap}>
// // //           {terminalRunning || terminalOutput.length > 0 ? (
// // //             <>
// // //               <ScrollView
// // //                 ref={scrollRef}
// // //                 style={styles.outputScroll}
// // //                 contentContainerStyle={styles.outputContent}
// // //                 onScroll={handleScroll}
// // //                 scrollEventThrottle={32}
// // //                 onContentSizeChange={() => {
// // //                   if (pinnedRef.current) {
// // //                     scrollRef.current?.scrollToEnd({animated: false});
// // //                   }
// // //                 }}
// // //                 showsVerticalScrollIndicator={true}>
// // //                 <Text selectable style={styles.outputText}>
// // //                   {terminalOutput.length > 0
// // //                     ? terminalOutput
// // //                     : 'Shell starting...'}
// // //                   {terminalRunning ? ' \u258c' : ''}
// // //                 </Text>
// // //               </ScrollView>
// // //
// // //               {!pinned && (
// // //                 <Pressable
// // //                   style={styles.jumpChip}
// // //                   onPress={() => scrollToLatest(true)}>
// // //                   <Text style={styles.jumpChipText}>
// // //                     {'\u2193'} Latest output
// // //                   </Text>
// // //                 </Pressable>
// // //               )}
// // //             </>
// // //           ) : (
// // //             <View style={styles.startPanel}>
// // //               <Animated.View style={{opacity: cursorBlink}}>
// // //                 <View style={styles.startCursor} />
// // //               </Animated.View>
// // //               <Text style={styles.startTitle}>Ready when you are</Text>
// // //               <Text style={styles.startText}>
// // //                 Start the shell to run commands on this phone. Package
// // //                 installs need internet access and free storage.
// // //               </Text>
// // //               <PrimaryButton
// // //                 label="Start terminal"
// // //                 onPress={onStart}
// // //                 variant="cream"
// // //                 disabled={!linuxReady}
// // //               />
// // //             </View>
// // //           )}
// // //         </View>
// // //
// // //         {/* Quick commands, one scrollable row */}
// // //         <ScrollView
// // //           horizontal
// // //           showsHorizontalScrollIndicator={false}
// // //           style={styles.quickRow}
// // //           contentContainerStyle={styles.quickRowContent}
// // //           keyboardShouldPersistTaps="handled">
// // //           {QUICK_COMMANDS.map(item => (
// // //             <Pressable
// // //               key={item}
// // //               style={styles.quickChip}
// // //               onPress={() => {
// // //                 setCommand(item);
// // //                 inputRef.current?.focus();
// // //               }}>
// // //               <Text style={styles.quickChipText}>{item}</Text>
// // //             </Pressable>
// // //           ))}
// // //         </ScrollView>
// // //
// // //         {/* Command input */}
// // //         <View style={styles.commandRow}>
// // //           <Text style={styles.commandPrompt}>$</Text>
// // //           <TextInput
// // //             ref={inputRef}
// // //             style={styles.commandInput}
// // //             value={command}
// // //             onChangeText={setCommand}
// // //             placeholder="Type a command..."
// // //             placeholderTextColor={COLORS.tealTextOnDark}
// // //             editable={terminalRunning}
// // //             autoCapitalize="none"
// // //             autoCorrect={false}
// // //             blurOnSubmit={false}
// // //             onSubmitEditing={sendCommand}
// // //             returnKeyType="send"
// // //           />
// // //           <TouchableOpacity
// // //             style={[styles.runButton, !terminalRunning && styles.disabled]}
// // //             disabled={!terminalRunning}
// // //             onPress={sendCommand}>
// // //             <Text style={styles.runButtonText}>Run</Text>
// // //           </TouchableOpacity>
// // //         </View>
// // //
// // //         {/* Controls */}
// // //         <View style={styles.controls}>
// // //           <TouchableOpacity
// // //             style={[styles.control, !terminalRunning && styles.disabled]}
// // //             disabled={!terminalRunning}
// // //             onPress={() => sendControl('\u0003')}>
// // //             <Text style={styles.controlText}>Ctrl + C</Text>
// // //           </TouchableOpacity>
// // //           <TouchableOpacity
// // //             style={[styles.control, !terminalRunning && styles.disabled]}
// // //             disabled={!terminalRunning}
// // //             onPress={() => sendControl('\u0004')}>
// // //             <Text style={styles.controlText}>Ctrl + D</Text>
// // //           </TouchableOpacity>
// // //
// // //           <View style={styles.controlSpacer} />
// // //
// // //           {terminalRunning ? (
// // //             <TouchableOpacity style={styles.stopButton} onPress={onStop}>
// // //               <Text style={styles.stopButtonText}>Stop</Text>
// // //             </TouchableOpacity>
// // //           ) : (
// // //             terminalOutput.length > 0 && (
// // //               <TouchableOpacity
// // //                 style={[styles.stopButton, !linuxReady && styles.disabled]}
// // //                 disabled={!linuxReady}
// // //                 onPress={onStart}>
// // //                 <Text style={styles.stopButtonText}>Start again</Text>
// // //               </TouchableOpacity>
// // //             )
// // //           )}
// // //         </View>
// // //       </View>
// // //     </View>
// // //   );
// // // };
// // //
// // // const styles = StyleSheet.create({
// // //   root: {
// // //     flex: 1,
// // //   },
// // //
// // //   header: {
// // //     flexDirection: 'row',
// // //     alignItems: 'center',
// // //     paddingBottom: 10,
// // //     gap: 10,
// // //   },
// // //
// // //   backLink: {
// // //     paddingVertical: 4,
// // //     paddingRight: 6,
// // //   },
// // //
// // //   backLinkText: {
// // //     fontSize: 13,
// // //     fontWeight: '700',
// // //     color: COLORS.tealTextSoft,
// // //   },
// // //
// // //   headerTitle: {
// // //     flex: 1,
// // //     fontSize: 17,
// // //     fontWeight: '800',
// // //     color: COLORS.cream,
// // //   },
// // //
// // //   badge: {
// // //     flexDirection: 'row',
// // //     alignItems: 'center',
// // //     gap: 5,
// // //     paddingHorizontal: 9,
// // //     paddingVertical: 5,
// // //     borderRadius: 9,
// // //   },
// // //
// // //   badgeOn: {
// // //     backgroundColor: COLORS.softTeal,
// // //   },
// // //
// // //   badgeOff: {
// // //     backgroundColor: COLORS.tealDeep,
// // //   },
// // //
// // //   badgeText: {
// // //     fontSize: 9,
// // //     fontWeight: '800',
// // //     color: COLORS.tealTextOnDark,
// // //   },
// // //
// // //   badgeTextOn: {
// // //     color: COLORS.tealDark,
// // //   },
// // //
// // //   console: {
// // //     flex: 1,
// // //     backgroundColor: COLORS.tealDeep,
// // //     borderRadius: 18,
// // //     padding: 10,
// // //   },
// // //
// // //   consoleTop: {
// // //     flexDirection: 'row',
// // //     alignItems: 'center',
// // //     gap: 9,
// // //     paddingHorizontal: 4,
// // //     paddingBottom: 8,
// // //   },
// // //
// // //   consoleDots: {
// // //     flexDirection: 'row',
// // //     gap: 5,
// // //   },
// // //
// // //   consoleDot: {
// // //     width: 8,
// // //     height: 8,
// // //     borderRadius: 4,
// // //     opacity: 0.85,
// // //   },
// // //
// // //   consoleTitle: {
// // //     flex: 1,
// // //     fontSize: 11,
// // //     fontWeight: '700',
// // //     color: COLORS.tealTextOnDark,
// // //   },
// // //
// // //   outputWrap: {
// // //     flex: 1,
// // //     backgroundColor: COLORS.tealDark,
// // //     borderRadius: 12,
// // //     overflow: 'hidden',
// // //   },
// // //
// // //   outputScroll: {
// // //     flex: 1,
// // //   },
// // //
// // //   outputContent: {
// // //     padding: 10,
// // //     paddingBottom: 16,
// // //   },
// // //
// // //   outputText: {
// // //     fontFamily: 'monospace',
// // //     fontSize: 12,
// // //     lineHeight: 17,
// // //     color: COLORS.cream,
// // //   },
// // //
// // //   jumpChip: {
// // //     position: 'absolute',
// // //     right: 10,
// // //     bottom: 10,
// // //     backgroundColor: COLORS.softTeal,
// // //     paddingHorizontal: 11,
// // //     paddingVertical: 7,
// // //     borderRadius: 999,
// // //     elevation: 4,
// // //   },
// // //
// // //   jumpChipText: {
// // //     fontSize: 10,
// // //     fontWeight: '800',
// // //     color: COLORS.tealDark,
// // //   },
// // //
// // //   startPanel: {
// // //     flex: 1,
// // //     alignItems: 'center',
// // //     justifyContent: 'center',
// // //     padding: 20,
// // //   },
// // //
// // //   startCursor: {
// // //     width: 9,
// // //     height: 18,
// // //     borderRadius: 2,
// // //     backgroundColor: COLORS.cream,
// // //     marginBottom: 10,
// // //   },
// // //
// // //   startTitle: {
// // //     fontSize: 16,
// // //     fontWeight: '800',
// // //     color: COLORS.cream,
// // //   },
// // //
// // //   startText: {
// // //     fontSize: 12,
// // //     lineHeight: 18,
// // //     color: COLORS.tealTextSoft,
// // //     textAlign: 'center',
// // //     marginTop: 6,
// // //     marginBottom: 16,
// // //   },
// // //
// // //   quickRow: {
// // //     flexGrow: 0,
// // //     marginTop: 9,
// // //   },
// // //
// // //   quickRowContent: {
// // //     gap: 7,
// // //     paddingHorizontal: 1,
// // //   },
// // //
// // //   quickChip: {
// // //     backgroundColor: COLORS.tealDark,
// // //     paddingHorizontal: 11,
// // //     paddingVertical: 8,
// // //     borderRadius: 10,
// // //   },
// // //
// // //   quickChipText: {
// // //     fontFamily: 'monospace',
// // //     fontSize: 11,
// // //     color: COLORS.softTeal,
// // //   },
// // //
// // //   commandRow: {
// // //     flexDirection: 'row',
// // //     alignItems: 'center',
// // //     backgroundColor: COLORS.tealDark,
// // //     borderRadius: 12,
// // //     paddingLeft: 12,
// // //     marginTop: 8,
// // //   },
// // //
// // //   commandPrompt: {
// // //     fontFamily: 'monospace',
// // //     fontSize: 16,
// // //     color: COLORS.softTeal,
// // //     marginRight: 8,
// // //   },
// // //
// // //   commandInput: {
// // //     flex: 1,
// // //     minWidth: 0,
// // //     fontFamily: 'monospace',
// // //     fontSize: 13,
// // //     color: COLORS.cream,
// // //     paddingVertical: 11,
// // //   },
// // //
// // //   runButton: {
// // //     backgroundColor: COLORS.cream,
// // //     paddingHorizontal: 15,
// // //     paddingVertical: 10,
// // //     borderRadius: 9,
// // //     margin: 4,
// // //   },
// // //
// // //   runButtonText: {
// // //     fontSize: 12,
// // //     fontWeight: '800',
// // //     color: COLORS.tealDark,
// // //   },
// // //
// // //   controls: {
// // //     flexDirection: 'row',
// // //     alignItems: 'center',
// // //     gap: 7,
// // //     marginTop: 8,
// // //   },
// // //
// // //   control: {
// // //     backgroundColor: COLORS.tealDark,
// // //     paddingHorizontal: 12,
// // //     paddingVertical: 9,
// // //     borderRadius: 10,
// // //   },
// // //
// // //   controlText: {
// // //     fontSize: 10,
// // //     fontWeight: '700',
// // //     color: COLORS.softTeal,
// // //   },
// // //
// // //   controlSpacer: {
// // //     flex: 1,
// // //   },
// // //
// // //   stopButton: {
// // //     backgroundColor: COLORS.sand,
// // //     paddingHorizontal: 14,
// // //     paddingVertical: 9,
// // //     borderRadius: 10,
// // //   },
// // //
// // //   stopButtonText: {
// // //     fontSize: 10,
// // //     fontWeight: '800',
// // //     color: COLORS.tealDark,
// // //   },
// // //
// // //   disabled: {
// // //     opacity: 0.45,
// // //   },
// // // });
// // //
// // // export default TerminalScreen;
// //
// //
// // import React, {useRef, useState} from 'react';
// // import {
// //   Animated,
// //   Pressable,
// //   ScrollView,
// //   StyleSheet,
// //   Text,
// //   TextInput,
// //   TouchableOpacity,
// //   View,
// // } from 'react-native';
// // import {COLORS} from '../../theme';
// // import {BlinkDot, PrimaryButton} from '../../components/ui';
// //
// // /* ============================================================
// //    TerminalScreen
// //
// //    Full height console. The output pane owns most of the screen
// //    and scrolls on its own. New output keeps the view pinned to
// //    the bottom unless the user has scrolled up to read, in which
// //    case a small Latest chip brings them back.
// //
// //    Back (the header link here, hardware back in AppFlow) goes
// //    to the dashboard. This screen no longer knows setup exists.
// //
// //    All pty traffic goes through writeTerminal from the hook.
// //    Nothing about the native bridge changed.
// //    ============================================================ */
// //
// // const QUICK_COMMANDS = [
// //   'ls -la',
// //   'uname -a',
// //   'apt update',
// //   'apt install python3',
// //   'df -h',
// //   'free -m',
// // ];
// //
// // /* How close to the bottom still counts as pinned, in px */
// // const PIN_THRESHOLD = 48;
// //
// // type Props = {
// //   terminalRunning: boolean;
// //   terminalOutput: string;
// //   linuxReady: boolean;
// //   onStart: () => void;
// //   onStop: () => void;
// //   writeTerminal: (input: string) => Promise<void>;
// //   onBack: () => void;
// // };
// //
// // const TerminalScreen = ({
// //   terminalRunning,
// //   terminalOutput,
// //   linuxReady,
// //   onStart,
// //   onStop,
// //   writeTerminal,
// //   onBack,
// // }: Props) => {
// //   const [command, setCommand] = useState('');
// //   const inputRef = useRef<TextInput>(null);
// //
// //   const scrollRef = useRef<ScrollView>(null);
// //   const pinnedRef = useRef(true);
// //   const [pinned, setPinned] = useState(true);
// //
// //   const cursorBlink = useRef(new Animated.Value(1)).current;
// //
// //   React.useEffect(() => {
// //     Animated.loop(
// //       Animated.sequence([
// //         Animated.timing(cursorBlink, {
// //           toValue: 0,
// //           duration: 80,
// //           delay: 480,
// //           useNativeDriver: true,
// //         }),
// //         Animated.timing(cursorBlink, {
// //           toValue: 1,
// //           duration: 80,
// //           delay: 480,
// //           useNativeDriver: true,
// //         }),
// //       ]),
// //     ).start();
// //   }, [cursorBlink]);
// //
// //   const scrollToLatest = (animated: boolean) => {
// //     pinnedRef.current = true;
// //     setPinned(true);
// //     scrollRef.current?.scrollToEnd({animated});
// //   };
// //
// //   const handleScroll = (event: any) => {
// //     const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
// //     const distanceFromBottom =
// //       contentSize.height - layoutMeasurement.height - contentOffset.y;
// //     const nowPinned = distanceFromBottom < PIN_THRESHOLD;
// //
// //     if (nowPinned !== pinnedRef.current) {
// //       pinnedRef.current = nowPinned;
// //       setPinned(nowPinned);
// //     }
// //   };
// //
// //   const sendCommand = async () => {
// //     if (!terminalRunning) {
// //       return;
// //     }
// //
// //     /* An empty send acts as a plain Enter, which shell prompts
// //        sometimes need */
// //     const next = command.trim();
// //     setCommand('');
// //
// //     await writeTerminal(next.length > 0 ? `${next}\n` : '\n');
// //
// //     scrollToLatest(true);
// //     inputRef.current?.focus();
// //   };
// //
// //   const sendControl = async (char: string) => {
// //     if (!terminalRunning) {
// //       return;
// //     }
// //     await writeTerminal(char);
// //     scrollToLatest(true);
// //   };
// //
// //   return (
// //     <View style={styles.root}>
// //       {/* Compact header */}
// //       <View style={styles.header}>
// //         <Pressable style={styles.backLink} onPress={onBack} hitSlop={10}>
// //           <Text style={styles.backLinkText}>{'\u2039'} Dashboard</Text>
// //         </Pressable>
// //
// //         <Text style={styles.headerTitle}>Terminal</Text>
// //
// //         <View
// //           style={[
// //             styles.badge,
// //             terminalRunning ? styles.badgeOn : styles.badgeOff,
// //           ]}>
// //           {terminalRunning && <BlinkDot color={COLORS.tealDark} size={5} />}
// //           <Text
// //             style={[
// //               styles.badgeText,
// //               terminalRunning && styles.badgeTextOn,
// //             ]}>
// //             {terminalRunning ? 'running' : 'stopped'}
// //           </Text>
// //         </View>
// //       </View>
// //
// //       {/* Console fills everything below the header */}
// //       <View style={styles.console}>
// //         <View style={styles.consoleTop}>
// //           <View style={styles.consoleDots}>
// //             <View style={[styles.consoleDot, {backgroundColor: COLORS.sand}]} />
// //             <View
// //               style={[styles.consoleDot, {backgroundColor: COLORS.cream}]}
// //             />
// //             <View
// //               style={[styles.consoleDot, {backgroundColor: COLORS.softTeal}]}
// //             />
// //           </View>
// //           <Text style={styles.consoleTitle}>debian {'\u00b7'} bash</Text>
// //         </View>
// //
// //         {/* Output pane */}
// //         <View style={styles.outputWrap}>
// //           {terminalRunning || terminalOutput.length > 0 ? (
// //             <>
// //               <ScrollView
// //                 ref={scrollRef}
// //                 style={styles.outputScroll}
// //                 contentContainerStyle={styles.outputContent}
// //                 onScroll={handleScroll}
// //                 scrollEventThrottle={32}
// //                 onContentSizeChange={() => {
// //                   if (pinnedRef.current) {
// //                     scrollRef.current?.scrollToEnd({animated: false});
// //                   }
// //                 }}
// //                 showsVerticalScrollIndicator={true}>
// //                 <Text selectable style={styles.outputText}>
// //                   {terminalOutput.length > 0
// //                     ? terminalOutput
// //                     : 'Shell starting...'}
// //                   {terminalRunning ? ' \u258c' : ''}
// //                 </Text>
// //               </ScrollView>
// //
// //               {!pinned && (
// //                 <Pressable
// //                   style={styles.jumpChip}
// //                   onPress={() => scrollToLatest(true)}>
// //                   <Text style={styles.jumpChipText}>
// //                     {'\u2193'} Latest output
// //                   </Text>
// //                 </Pressable>
// //               )}
// //             </>
// //           ) : (
// //             <View style={styles.startPanel}>
// //               <Animated.View style={{opacity: cursorBlink}}>
// //                 <View style={styles.startCursor} />
// //               </Animated.View>
// //               <Text style={styles.startTitle}>Ready when you are</Text>
// //               <Text style={styles.startText}>
// //                 Start the shell to run commands on this phone. Package
// //                 installs need internet access and free storage.
// //               </Text>
// //               <PrimaryButton
// //                 label="Start terminal"
// //                 onPress={onStart}
// //                 variant="cream"
// //                 disabled={!linuxReady}
// //               />
// //             </View>
// //           )}
// //         </View>
// //
// //         {/* Quick commands, one scrollable row */}
// //         <ScrollView
// //           horizontal
// //           showsHorizontalScrollIndicator={false}
// //           style={styles.quickRow}
// //           contentContainerStyle={styles.quickRowContent}
// //           keyboardShouldPersistTaps="handled">
// //           {QUICK_COMMANDS.map(item => (
// //             <Pressable
// //               key={item}
// //               style={styles.quickChip}
// //               onPress={() => {
// //                 setCommand(item);
// //                 inputRef.current?.focus();
// //               }}>
// //               <Text style={styles.quickChipText}>{item}</Text>
// //             </Pressable>
// //           ))}
// //         </ScrollView>
// //
// //         {/* Command input */}
// //         <View style={styles.commandRow}>
// //           <Text style={styles.commandPrompt}>$</Text>
// //           <TextInput
// //             ref={inputRef}
// //             style={styles.commandInput}
// //             value={command}
// //             onChangeText={setCommand}
// //             placeholder="Type a command..."
// //             placeholderTextColor={COLORS.tealTextOnDark}
// //             editable={terminalRunning}
// //             autoCapitalize="none"
// //             autoCorrect={false}
// //             blurOnSubmit={false}
// //             onSubmitEditing={sendCommand}
// //             returnKeyType="send"
// //           />
// //           <TouchableOpacity
// //             style={[styles.runButton, !terminalRunning && styles.disabled]}
// //             disabled={!terminalRunning}
// //             onPress={sendCommand}>
// //             <Text style={styles.runButtonText}>Run</Text>
// //           </TouchableOpacity>
// //         </View>
// //
// //         {/* Controls */}
// //         <View style={styles.controls}>
// //           <TouchableOpacity
// //             style={[styles.control, !terminalRunning && styles.disabled]}
// //             disabled={!terminalRunning}
// //             onPress={() => sendControl('\u0003')}>
// //             <Text style={styles.controlText}>Ctrl + C</Text>
// //           </TouchableOpacity>
// //           <TouchableOpacity
// //             style={[styles.control, !terminalRunning && styles.disabled]}
// //             disabled={!terminalRunning}
// //             onPress={() => sendControl('\u0004')}>
// //             <Text style={styles.controlText}>Ctrl + D</Text>
// //           </TouchableOpacity>
// //
// //           <View style={styles.controlSpacer} />
// //
// //           {terminalRunning ? (
// //             <TouchableOpacity style={styles.stopButton} onPress={onStop}>
// //               <Text style={styles.stopButtonText}>Stop</Text>
// //             </TouchableOpacity>
// //           ) : (
// //             terminalOutput.length > 0 && (
// //               <TouchableOpacity
// //                 style={[styles.stopButton, !linuxReady && styles.disabled]}
// //                 disabled={!linuxReady}
// //                 onPress={onStart}>
// //                 <Text style={styles.stopButtonText}>Start again</Text>
// //               </TouchableOpacity>
// //             )
// //           )}
// //         </View>
// //       </View>
// //     </View>
// //   );
// // };
// //
// // const styles = StyleSheet.create({
// //   root: {
// //     flex: 1,
// //   },
// //
// //   header: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     paddingBottom: 10,
// //     gap: 10,
// //   },
// //
// //   backLink: {
// //     paddingVertical: 4,
// //     paddingRight: 6,
// //   },
// //
// //   backLinkText: {
// //     fontSize: 13,
// //     fontWeight: '700',
// //     color: COLORS.tealTextSoft,
// //   },
// //
// //   headerTitle: {
// //     flex: 1,
// //     fontSize: 17,
// //     fontWeight: '800',
// //     color: COLORS.cream,
// //   },
// //
// //   badge: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     gap: 5,
// //     paddingHorizontal: 9,
// //     paddingVertical: 5,
// //     borderRadius: 9,
// //   },
// //
// //   badgeOn: {
// //     backgroundColor: COLORS.softTeal,
// //   },
// //
// //   badgeOff: {
// //     backgroundColor: COLORS.tealDeep,
// //   },
// //
// //   badgeText: {
// //     fontSize: 9,
// //     fontWeight: '800',
// //     color: COLORS.tealTextOnDark,
// //   },
// //
// //   badgeTextOn: {
// //     color: COLORS.tealDark,
// //   },
// //
// //   console: {
// //     flex: 1,
// //     backgroundColor: COLORS.tealDeep,
// //     borderRadius: 18,
// //     padding: 10,
// //     marginBottom: 12,
// //   },
// //
// //   consoleTop: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     gap: 9,
// //     paddingHorizontal: 4,
// //     paddingBottom: 8,
// //   },
// //
// //   consoleDots: {
// //     flexDirection: 'row',
// //     gap: 5,
// //   },
// //
// //   consoleDot: {
// //     width: 8,
// //     height: 8,
// //     borderRadius: 4,
// //     opacity: 0.85,
// //   },
// //
// //   consoleTitle: {
// //     flex: 1,
// //     fontSize: 11,
// //     fontWeight: '700',
// //     color: COLORS.tealTextOnDark,
// //   },
// //
// //   outputWrap: {
// //     flex: 1,
// //     backgroundColor: COLORS.tealDark,
// //     borderRadius: 12,
// //     overflow: 'hidden',
// //   },
// //
// //   outputScroll: {
// //     flex: 1,
// //   },
// //
// //   outputContent: {
// //     padding: 10,
// //     paddingBottom: 16,
// //   },
// //
// //   outputText: {
// //     fontFamily: 'monospace',
// //     fontSize: 12,
// //     lineHeight: 17,
// //     color: COLORS.cream,
// //   },
// //
// //   jumpChip: {
// //     position: 'absolute',
// //     right: 10,
// //     bottom: 10,
// //     backgroundColor: COLORS.softTeal,
// //     paddingHorizontal: 11,
// //     paddingVertical: 7,
// //     borderRadius: 999,
// //     elevation: 4,
// //   },
// //
// //   jumpChipText: {
// //     fontSize: 10,
// //     fontWeight: '800',
// //     color: COLORS.tealDark,
// //   },
// //
// //   startPanel: {
// //     flex: 1,
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //     padding: 20,
// //   },
// //
// //   startCursor: {
// //     width: 9,
// //     height: 18,
// //     borderRadius: 2,
// //     backgroundColor: COLORS.cream,
// //     marginBottom: 10,
// //   },
// //
// //   startTitle: {
// //     fontSize: 16,
// //     fontWeight: '800',
// //     color: COLORS.cream,
// //   },
// //
// //   startText: {
// //     fontSize: 12,
// //     lineHeight: 18,
// //     color: COLORS.tealTextSoft,
// //     textAlign: 'center',
// //     marginTop: 6,
// //     marginBottom: 16,
// //   },
// //
// //   quickRow: {
// //     flexGrow: 0,
// //     marginTop: 9,
// //   },
// //
// //   quickRowContent: {
// //     gap: 7,
// //     paddingHorizontal: 1,
// //   },
// //
// //   quickChip: {
// //     backgroundColor: COLORS.tealDark,
// //     paddingHorizontal: 11,
// //     paddingVertical: 8,
// //     borderRadius: 10,
// //   },
// //
// //   quickChipText: {
// //     fontFamily: 'monospace',
// //     fontSize: 11,
// //     color: COLORS.softTeal,
// //   },
// //
// //   commandRow: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     backgroundColor: COLORS.tealDark,
// //     borderRadius: 12,
// //     paddingLeft: 12,
// //     marginTop: 8,
// //   },
// //
// //   commandPrompt: {
// //     fontFamily: 'monospace',
// //     fontSize: 16,
// //     color: COLORS.softTeal,
// //     marginRight: 8,
// //   },
// //
// //   commandInput: {
// //     flex: 1,
// //     minWidth: 0,
// //     fontFamily: 'monospace',
// //     fontSize: 13,
// //     color: COLORS.cream,
// //     paddingVertical: 11,
// //   },
// //
// //   runButton: {
// //     backgroundColor: COLORS.cream,
// //     paddingHorizontal: 15,
// //     paddingVertical: 10,
// //     borderRadius: 9,
// //     margin: 4,
// //   },
// //
// //   runButtonText: {
// //     fontSize: 12,
// //     fontWeight: '800',
// //     color: COLORS.tealDark,
// //   },
// //
// //   controls: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     gap: 7,
// //     marginTop: 8,
// //   },
// //
// //   control: {
// //     backgroundColor: COLORS.tealDark,
// //     paddingHorizontal: 12,
// //     paddingVertical: 9,
// //     borderRadius: 10,
// //   },
// //
// //   controlText: {
// //     fontSize: 10,
// //     fontWeight: '700',
// //     color: COLORS.softTeal,
// //   },
// //
// //   controlSpacer: {
// //     flex: 1,
// //   },
// //
// //   stopButton: {
// //     backgroundColor: COLORS.sand,
// //     paddingHorizontal: 14,
// //     paddingVertical: 9,
// //     borderRadius: 10,
// //   },
// //
// //   stopButtonText: {
// //     fontSize: 10,
// //     fontWeight: '800',
// //     color: COLORS.tealDark,
// //   },
// //
// //   disabled: {
// //     opacity: 0.45,
// //   },
// // });
// //
// // export default TerminalScreen;
//
//
// import React, {useRef, useState} from 'react';
// import {
//   Animated,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native';
// import {COLORS} from '../../theme';
// import {BlinkDot, PrimaryButton} from '../../components/ui';
//
// /* ============================================================
//    TerminalScreen
//
//    Full height console. The output pane owns most of the screen
//    and scrolls on its own. New output keeps the view pinned to
//    the bottom unless the user has scrolled up to read, in which
//    case a small Latest chip brings them back.
//
//    Back (the header link here, hardware back in AppFlow) goes
//    to the dashboard. This screen no longer knows setup exists.
//
//    All pty traffic goes through writeTerminal from the hook.
//    Nothing about the native bridge changed.
//    ============================================================ */
//
// const QUICK_COMMANDS = [
//   'ls -la',
//   'uname -a',
//   'apt update',
//   'apt install python3',
//   'df -h',
//   'free -m',
// ];
//
// /* How close to the bottom still counts as pinned, in px */
// const PIN_THRESHOLD = 48;
//
// type Props = {
//   terminalRunning: boolean;
//   terminalOutput: string;
//   linuxReady: boolean;
//   onStart: () => void;
//   onStop: () => void;
//   writeTerminal: (input: string) => Promise<void>;
//   onBack: () => void;
// };
//
// const TerminalScreen = ({
//   terminalRunning,
//   terminalOutput,
//   linuxReady,
//   onStart,
//   onStop,
//   writeTerminal,
//   onBack,
// }: Props) => {
//   const [command, setCommand] = useState('');
//   const inputRef = useRef<TextInput>(null);
//
//   const scrollRef = useRef<ScrollView>(null);
//   const pinnedRef = useRef(true);
//   const [pinned, setPinned] = useState(true);
//
//   const cursorBlink = useRef(new Animated.Value(1)).current;
//
//   React.useEffect(() => {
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
//   }, [cursorBlink]);
//
//   const scrollToLatest = (animated: boolean) => {
//     pinnedRef.current = true;
//     setPinned(true);
//     scrollRef.current?.scrollToEnd({animated});
//   };
//
//   const handleScroll = (event: any) => {
//     const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
//     const distanceFromBottom =
//       contentSize.height - layoutMeasurement.height - contentOffset.y;
//     const nowPinned = distanceFromBottom < PIN_THRESHOLD;
//
//     if (nowPinned !== pinnedRef.current) {
//       pinnedRef.current = nowPinned;
//       setPinned(nowPinned);
//     }
//   };
//
//   const sendCommand = async () => {
//     if (!terminalRunning) {
//       return;
//     }
//
//     /* An empty send acts as a plain Enter, which shell prompts
//        sometimes need */
//     const next = command.trim();
//     setCommand('');
//
//     await writeTerminal(next.length > 0 ? `${next}\n` : '\n');
//
//     scrollToLatest(true);
//     inputRef.current?.focus();
//   };
//
//   const sendControl = async (char: string) => {
//     if (!terminalRunning) {
//       return;
//     }
//     await writeTerminal(char);
//     scrollToLatest(true);
//   };
//
//   return (
//     <View style={styles.root}>
//       {/* Compact header */}
//       <View style={styles.header}>
//         <Pressable style={styles.backLink} onPress={onBack} hitSlop={10}>
//           <Text style={styles.backLinkText}>{'\u2039'} Dashboard</Text>
//         </Pressable>
//
//         <Text style={styles.headerTitle}>Terminal</Text>
//
//         <View
//           style={[
//             styles.badge,
//             terminalRunning ? styles.badgeOn : styles.badgeOff,
//           ]}>
//           {terminalRunning && <BlinkDot color={COLORS.tealDark} size={5} />}
//           <Text
//             style={[
//               styles.badgeText,
//               terminalRunning && styles.badgeTextOn,
//             ]}>
//             {terminalRunning ? 'running' : 'stopped'}
//           </Text>
//         </View>
//       </View>
//
//       {/* Console fills everything below the header */}
//       <View style={styles.console}>
//         <View style={styles.consoleTop}>
//           <View style={styles.consoleDots}>
//             <View style={[styles.consoleDot, {backgroundColor: COLORS.sand}]} />
//             <View
//               style={[styles.consoleDot, {backgroundColor: COLORS.cream}]}
//             />
//             <View
//               style={[styles.consoleDot, {backgroundColor: COLORS.softTeal}]}
//             />
//           </View>
//           <Text style={styles.consoleTitle}>debian {'\u00b7'} bash</Text>
//         </View>
//
//         {/* Output pane */}
//         <View style={styles.outputWrap}>
//           {terminalRunning || terminalOutput.length > 0 ? (
//             <>
//               <ScrollView
//                 ref={scrollRef}
//                 style={styles.outputScroll}
//                 contentContainerStyle={styles.outputContent}
//                 onScroll={handleScroll}
//                 scrollEventThrottle={32}
//                 onContentSizeChange={() => {
//                   if (pinnedRef.current) {
//                     scrollRef.current?.scrollToEnd({animated: false});
//                   }
//                 }}
//                 showsVerticalScrollIndicator={true}>
//                 <Text selectable style={styles.outputText}>
//                   {terminalOutput.length > 0
//                     ? terminalOutput
//                     : 'Shell starting...'}
//                   {terminalRunning ? ' \u258c' : ''}
//                 </Text>
//               </ScrollView>
//
//               {!pinned && (
//                 <Pressable
//                   style={styles.jumpChip}
//                   onPress={() => scrollToLatest(true)}>
//                   <Text style={styles.jumpChipText}>
//                     {'\u2193'} Latest output
//                   </Text>
//                 </Pressable>
//               )}
//             </>
//           ) : (
//             <View style={styles.startPanel}>
//               <Animated.View style={{opacity: cursorBlink}}>
//                 <View style={styles.startCursor} />
//               </Animated.View>
//               <Text style={styles.startTitle}>Ready when you are</Text>
//               <Text style={styles.startText}>
//                 Start the shell to run commands on this phone. Package
//                 installs need internet access and free storage.
//               </Text>
//               <PrimaryButton
//                 label="Start terminal"
//                 onPress={onStart}
//                 variant="cream"
//                 disabled={!linuxReady}
//               />
//             </View>
//           )}
//         </View>
//
//         {/* Quick commands, one scrollable row */}
//         <ScrollView
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           style={styles.quickRow}
//           contentContainerStyle={styles.quickRowContent}
//           keyboardShouldPersistTaps="handled">
//           {QUICK_COMMANDS.map(item => (
//             <Pressable
//               key={item}
//               style={styles.quickChip}
//               onPress={() => {
//                 setCommand(item);
//                 inputRef.current?.focus();
//               }}>
//               <Text style={styles.quickChipText}>{item}</Text>
//             </Pressable>
//           ))}
//         </ScrollView>
//
//         {/* Command input */}
//         <View style={styles.commandRow}>
//           <Text style={styles.commandPrompt}>$</Text>
//           <TextInput
//             ref={inputRef}
//             style={styles.commandInput}
//             value={command}
//             onChangeText={setCommand}
//             placeholder="Type a command..."
//             placeholderTextColor={COLORS.tealTextOnDark}
//             editable={terminalRunning}
//             autoCapitalize="none"
//             autoCorrect={false}
//             blurOnSubmit={false}
//             onSubmitEditing={sendCommand}
//             returnKeyType="send"
//           />
//           <TouchableOpacity
//             style={[styles.runButton, !terminalRunning && styles.disabled]}
//             disabled={!terminalRunning}
//             onPress={sendCommand}>
//             <Text style={styles.runButtonText}>Run</Text>
//           </TouchableOpacity>
//         </View>
//
//         {/* Controls */}
//         <View style={styles.controls}>
//           <TouchableOpacity
//             style={[styles.control, !terminalRunning && styles.disabled]}
//             disabled={!terminalRunning}
//             onPress={() => sendControl('\u0003')}>
//             <Text style={styles.controlText}>Ctrl + C</Text>
//           </TouchableOpacity>
//           <TouchableOpacity
//             style={[styles.control, !terminalRunning && styles.disabled]}
//             disabled={!terminalRunning}
//             onPress={() => sendControl('\u0004')}>
//             <Text style={styles.controlText}>Ctrl + D</Text>
//           </TouchableOpacity>
//
//           <View style={styles.controlSpacer} />
//
//           {terminalRunning ? (
//             <TouchableOpacity style={styles.stopButton} onPress={onStop}>
//               <Text style={styles.stopButtonText}>Stop</Text>
//             </TouchableOpacity>
//           ) : (
//             terminalOutput.length > 0 && (
//               <TouchableOpacity
//                 style={[styles.stopButton, !linuxReady && styles.disabled]}
//                 disabled={!linuxReady}
//                 onPress={onStart}>
//                 <Text style={styles.stopButtonText}>Start again</Text>
//               </TouchableOpacity>
//             )
//           )}
//         </View>
//       </View>
//     </View>
//   );
// };
//
// const styles = StyleSheet.create({
//   root: {
//     flex: 1,
//   },
//
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingBottom: 10,
//     gap: 10,
//   },
//
//   backLink: {
//     paddingVertical: 4,
//     paddingRight: 6,
//   },
//
//   backLinkText: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.tealTextSoft,
//   },
//
//   headerTitle: {
//     flex: 1,
//     fontSize: 17,
//     fontWeight: '800',
//     color: COLORS.cream,
//   },
//
//   badge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     paddingHorizontal: 9,
//     paddingVertical: 5,
//     borderRadius: 9,
//   },
//
//   badgeOn: {
//     backgroundColor: COLORS.softTeal,
//   },
//
//   badgeOff: {
//     backgroundColor: COLORS.tealDeep,
//   },
//
//   badgeText: {
//     fontSize: 9,
//     fontWeight: '800',
//     color: COLORS.tealTextOnDark,
//   },
//
//   badgeTextOn: {
//     color: COLORS.tealDark,
//   },
//
//   console: {
//     flex: 1,
//     backgroundColor: COLORS.tealDeep,
//     borderRadius: 18,
//     padding: 10,
//     marginBottom: 12,
//   },
//
//   consoleTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     paddingHorizontal: 4,
//     paddingBottom: 8,
//   },
//
//   consoleDots: {
//     flexDirection: 'row',
//     gap: 5,
//   },
//
//   consoleDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     opacity: 0.85,
//   },
//
//   consoleTitle: {
//     flex: 1,
//     fontSize: 11,
//     fontWeight: '700',
//     color: COLORS.tealTextOnDark,
//   },
//
//   outputWrap: {
//     flex: 1,
//     backgroundColor: COLORS.tealDark,
//     borderRadius: 12,
//     overflow: 'hidden',
//   },
//
//   outputScroll: {
//     flex: 1,
//   },
//
//   outputContent: {
//     padding: 10,
//     paddingBottom: 16,
//   },
//
//   outputText: {
//     fontFamily: 'monospace',
//     fontSize: 12,
//     lineHeight: 17,
//     color: COLORS.cream,
//   },
//
//   jumpChip: {
//     position: 'absolute',
//     right: 10,
//     bottom: 10,
//     backgroundColor: COLORS.softTeal,
//     paddingHorizontal: 11,
//     paddingVertical: 7,
//     borderRadius: 999,
//     elevation: 4,
//   },
//
//   jumpChipText: {
//     fontSize: 10,
//     fontWeight: '800',
//     color: COLORS.tealDark,
//   },
//
//   startPanel: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 20,
//   },
//
//   startCursor: {
//     width: 9,
//     height: 18,
//     borderRadius: 2,
//     backgroundColor: COLORS.cream,
//     marginBottom: 10,
//   },
//
//   startTitle: {
//     fontSize: 16,
//     fontWeight: '800',
//     color: COLORS.cream,
//   },
//
//   startText: {
//     fontSize: 12,
//     lineHeight: 18,
//     color: COLORS.tealTextSoft,
//     textAlign: 'center',
//     marginTop: 6,
//     marginBottom: 16,
//   },
//
//   quickRow: {
//     flexGrow: 0,
//     marginTop: 9,
//   },
//
//   quickRowContent: {
//     gap: 7,
//     paddingHorizontal: 1,
//   },
//
//   quickChip: {
//     backgroundColor: COLORS.tealDark,
//     paddingHorizontal: 11,
//     paddingVertical: 8,
//     borderRadius: 10,
//   },
//
//   quickChipText: {
//     fontFamily: 'monospace',
//     fontSize: 11,
//     color: COLORS.softTeal,
//   },
//
//   commandRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: COLORS.tealDark,
//     borderRadius: 12,
//     paddingLeft: 12,
//     marginTop: 8,
//   },
//
//   commandPrompt: {
//     fontFamily: 'monospace',
//     fontSize: 16,
//     color: COLORS.softTeal,
//     marginRight: 8,
//   },
//
//   commandInput: {
//     flex: 1,
//     minWidth: 0,
//     fontFamily: 'monospace',
//     fontSize: 13,
//     color: COLORS.cream,
//     paddingVertical: 11,
//   },
//
//   runButton: {
//     backgroundColor: COLORS.cream,
//     paddingHorizontal: 15,
//     paddingVertical: 10,
//     borderRadius: 9,
//     margin: 4,
//   },
//
//   runButtonText: {
//     fontSize: 12,
//     fontWeight: '800',
//     color: COLORS.tealDark,
//   },
//
//   controls: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     marginTop: 8,
//   },
//
//   control: {
//     backgroundColor: COLORS.tealDark,
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//     borderRadius: 10,
//   },
//
//   controlText: {
//     fontSize: 10,
//     fontWeight: '700',
//     color: COLORS.softTeal,
//   },
//
//   controlSpacer: {
//     flex: 1,
//   },
//
//   stopButton: {
//     backgroundColor: COLORS.sand,
//     paddingHorizontal: 14,
//     paddingVertical: 9,
//     borderRadius: 10,
//   },
//
//   stopButtonText: {
//     fontSize: 10,
//     fontWeight: '800',
//     color: COLORS.tealDark,
//   },
//
//   disabled: {
//     opacity: 0.45,
//   },
// });
//
// export default TerminalScreen;

import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {COLORS} from '../../theme';

/* ============================================================
   TerminalScreen

   Full-height console opened from the dashboard. Output pins
   to the bottom while new text streams in; scrolling up
   releases the pin and a "Latest output" chip snaps back.
   Back (header link or hardware, handled in AppFlow) returns
   to the dashboard.
   ============================================================ */

type Props = {
  terminalRunning: boolean;
  terminalOutput: string;
  linuxReady: boolean;
  onStart: () => void;
  onStop: () => void;
  writeTerminal: (input: string) => Promise<void> | void;
  onBack: () => void;
};

const QUICK_COMMANDS = ['ls', 'pwd', 'uname -a', 'df -h', 'free -m'];

const TerminalScreen = ({
  terminalRunning,
  terminalOutput,
  linuxReady,
  onStart,
  onStop,
  writeTerminal,
  onBack,
}: Props) => {
  const scrollRef = useRef<ScrollView>(null);
  const [pinned, setPinned] = useState(true);
  const [command, setCommand] = useState('');
  const cursor = useRef(new Animated.Value(1)).current;

  /* Blinking cursor */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursor, {
          toValue: 0,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.timing(cursor, {
          toValue: 1,
          duration: 520,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [cursor]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const {layoutMeasurement, contentOffset, contentSize} = e.nativeEvent;
    const atBottom =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - 48;
    setPinned(atBottom);
  };

  const snapToLatest = () => {
    setPinned(true);
    scrollRef.current?.scrollToEnd({animated: true});
  };

  const send = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd || !terminalRunning) {
      return;
    }
    writeTerminal(cmd + '\n');
    setCommand('');
    setPinned(true);
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={({pressed}) => pressed && styles.pressed}>
          <Text style={styles.back}>{'\u2039'} Dashboard</Text>
        </Pressable>
        <View style={styles.statusWrap}>
          <View
            style={[
              styles.statusDot,
              terminalRunning ? styles.dotOn : styles.dotOff,
            ]}
          />
          <Text style={styles.statusText}>
            {terminalRunning ? 'Running' : 'Stopped'}
          </Text>
        </View>
      </View>

      {/* Output */}
      <View style={styles.outputWrap}>
        <ScrollView
          ref={scrollRef}
          style={styles.output}
          contentContainerStyle={styles.outputContent}
          onScroll={onScroll}
          scrollEventThrottle={80}
          onContentSizeChange={() => {
            if (pinned) {
              scrollRef.current?.scrollToEnd({animated: false});
            }
          }}>
          <Text selectable style={styles.outputText}>
            {terminalOutput || 'No output yet.'}
            {terminalRunning && (
              <Animated.Text style={[styles.cursor, {opacity: cursor}]}>
                {' \u258C'}
              </Animated.Text>
            )}
          </Text>
        </ScrollView>

        {!pinned && (
          <Pressable
            onPress={snapToLatest}
            style={({pressed}) => [
              styles.latestChip,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.latestChipText}>Latest output</Text>
          </Pressable>
        )}
      </View>

      {terminalRunning ? (
        <>
          {/* Quick commands */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsRow}
            contentContainerStyle={styles.chipsContent}>
            {QUICK_COMMANDS.map(c => (
              <Pressable
                key={c}
                onPress={() => send(c)}
                style={({pressed}) => [
                  styles.chip,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.chipText}>{c}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={onStop}
              style={({pressed}) => [
                styles.chip,
                styles.chipStop,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.chipStopText}>Stop session</Text>
            </Pressable>
          </ScrollView>

          {/* Input */}
          <View style={styles.inputRow}>
            <Text style={styles.prompt}>$</Text>
            <TextInput
              value={command}
              onChangeText={setCommand}
              onSubmitEditing={() => send(command)}
              blurOnSubmit={false}
              placeholder="Type a command"
              placeholderTextColor="#6E9894"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              returnKeyType="send"
            />
            <Pressable
              onPress={() => send(command)}
              style={({pressed}) => [
                styles.sendBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.sendBtnText}>Run</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.startPanel}>
          <Text style={styles.startTitle}>
            {linuxReady
              ? 'Session stopped'
              : 'Linux environment not ready'}
          </Text>
          <Text style={styles.startBody}>
            {linuxReady
              ? 'Start a session to run commands.'
              : 'Finish setup before opening a session.'}
          </Text>
          {linuxReady && (
            <Pressable
              onPress={onStart}
              android_ripple={{color: 'rgba(236, 229, 199, 0.2)'}}
              style={({pressed}) => [
                styles.startBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.startBtnText}>Start session</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.tealDark,
    paddingHorizontal: 14,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  back: {
    fontSize: 15,
    fontWeight: '700',
    color: '#C2DEDC',
  },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotOn: {
    backgroundColor: '#8FD3B6',
  },
  dotOff: {
    backgroundColor: '#8FB4B0',
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#C2DEDC',
  },

  outputWrap: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    overflow: 'hidden',
  },
  output: {
    flex: 1,
  },
  outputContent: {
    padding: 12,
    paddingBottom: 18,
  },
  outputText: {
    fontFamily: 'monospace',
    fontSize: 12.5,
    lineHeight: 19,
    color: '#CFE4E1',
  },
  cursor: {
    fontFamily: 'monospace',
    fontSize: 12.5,
    color: COLORS.cream,
  },
  latestChip: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: '#C2DEDC',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  latestChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.tealDark,
  },

  chipsRow: {
    flexGrow: 0,
    marginTop: 10,
  },
  chipsContent: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(194, 222, 220, 0.45)',
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipText: {
    fontFamily: 'monospace',
    fontSize: 12.5,
    color: '#CFE4E1',
  },
  chipStop: {
    borderColor: 'rgba(232, 192, 125, 0.6)',
  },
  chipStopText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#E8C07D',
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    paddingHorizontal: 12,
  },
  prompt: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: '#8FD3B6',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 13.5,
    color: COLORS.cream,
    paddingVertical: 11,
  },
  sendBtn: {
    borderRadius: 9,
    backgroundColor: COLORS.teal,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 8,
  },
  sendBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },

  startPanel: {
    paddingVertical: 22,
    alignItems: 'center',
    gap: 6,
  },
  startTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  startBody: {
    fontSize: 13,
    color: '#C2DEDC',
  },
  startBtn: {
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: COLORS.teal,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  startBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.cream,
  },

  pressed: {
    opacity: 0.85,
  },
});

export default TerminalScreen;
