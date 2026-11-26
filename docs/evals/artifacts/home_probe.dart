// This exact probe is run against both checkouts. It only imports baseline APIs.
import 'package:divein/main.dart';
import 'package:divein/models/device.dart';
import 'package:divein/providers/connection_provider.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

Future<void> openHome(WidgetTester tester) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        deviceInfoProvider.overrideWithValue(
          const DeviceInfo(
            deviceId: 'fixture',
            deviceName: 'Fixture',
            deviceType: DeviceType.macos,
            canHost: true,
            hostPriority: 2,
          ),
        ),
        // Keep both runs offline and avoid platform/network permissions.
        connectionProvider.overrideWith(
          (ref) => ConnectionNotifier()..setStatus(ConnectionStatus.offline),
        ),
      ],
      child: const DiveInApp(),
    ),
  );
}

Future<void> press(WidgetTester tester, String label) async {
  final button = find.text(label);
  expect(button, findsOneWidget);
  await tester.ensureVisible(button);
  await tester.tap(button);
  await tester.pump();
}

void main() {
  testWidgets('offline connection controls', (tester) async {
    await openHome(tester);
    expect(find.text('成为 Host'), findsOneWidget);
    expect(find.text('重新扫描'), findsOneWidget);
  });

  testWidgets('start a local session from home', (tester) async {
    await openHome(tester);
    await press(tester, '开始专注');
    await tester.pump(const Duration(seconds: 3));
    expect(find.text('24:57'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('pause and resume preserve elapsed work', (tester) async {
    await openHome(tester);
    await press(tester, '开始专注');
    await tester.pump(const Duration(seconds: 9));
    await press(tester, '暂停');
    await tester.pump(const Duration(minutes: 2));
    expect(find.text('24:51'), findsOneWidget);
    await press(tester, '继续');
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('24:50'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('resume after the deadline', (tester) async {
    await openHome(tester);
    await press(tester, '开始专注');
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await tester.pump(const Duration(minutes: 26));
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(find.text('00:00'), findsOneWidget);
    expect(find.text('本轮已完成'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}
