// NativeWind nie obsługuje className w komponentach Reanimated „z pudełka” –
// rejestrujemy je raz, żeby <Animated.View className="..."> działało wszędzie.

import { cssInterop } from 'nativewind';
import Animated from 'react-native-reanimated';

cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
