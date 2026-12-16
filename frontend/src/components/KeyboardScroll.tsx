import React, {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  ScrollViewProps,
  View,
} from 'react-native';

/* ============================================================
   Keyboard-safe scrolling.

   Two problems on Android phones: the keyboard covers the field
   being typed in, and the bottom of the form cannot be reached
   while the keyboard is open. This does not depend on the
   activity's windowSoftInputMode, which lives in the Android
   project we cannot change here.

   - KeyboardScrollView: a ScrollView that adds bottom padding
     equal to the keyboard height while it is open.
   - useScrollIntoView: a field calls it on focus to be scrolled
     above the keyboard.
   ============================================================ */

type ScrollContextValue = {
  scrollTo: (y: number) => void;
  measureIn: (node: any, done: (y: number) => void) => void;
};

const ScrollContext = createContext<ScrollContextValue | null>(null);

export const useKeyboardHeight = (): number => {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event =>
      setHeight(event.endCoordinates?.height ?? 0),
    );
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
};

export const KeyboardScrollView = forwardRef<ScrollView, ScrollViewProps>(
  ({contentContainerStyle, keyboardShouldPersistTaps, children, ...rest}, ref) => {
    const inner = useRef<ScrollView>(null);
    const keyboard = useKeyboardHeight();

    useImperativeHandle(ref, () => inner.current as ScrollView);

    const value: ScrollContextValue = {
      scrollTo: y => inner.current?.scrollTo({y: Math.max(0, y), animated: true}),
      measureIn: (node, done) => {
        const host: any = inner.current;
        if (!node?.measureLayout || !host) {
          return;
        }
        try {
          node.measureLayout(
            host.getInnerViewNode ? host.getInnerViewNode() : host,
            (_x: number, y: number) => done(y),
            () => undefined,
          );
        } catch {
          // measuring is best effort
        }
      },
    };

    return (
      <ScrollContext.Provider value={value}>
        <ScrollView
          ref={inner}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps ?? 'handled'}
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            contentContainerStyle,
            keyboard > 0 ? {paddingBottom: keyboard + 24} : null,
          ]}
          {...rest}>
          {children}
          {/* Extra room so the last field can sit above the keyboard. */}
          {keyboard > 0 ? <View style={{height: 8}} /> : null}
        </ScrollView>
      </ScrollContext.Provider>
    );
  },
);

/* Returns an onFocus handler that scrolls the given view ref so it
   sits comfortably above the keyboard. Works only inside a
   KeyboardScrollView; elsewhere it does nothing. */
export const useScrollIntoView = (nodeRef: React.RefObject<any>) => {
  const context = useContext(ScrollContext);

  return () => {
    if (!context) {
      return;
    }
    // Wait for the keyboard to settle before measuring.
    setTimeout(() => {
      context.measureIn(nodeRef.current, y => context.scrollTo(y - 120));
    }, Platform.OS === 'android' ? 250 : 80);
  };
};
