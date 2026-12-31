import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  formatClock,
  formatDistance,
  formatDuration,
  formatFare,
} from '../../../shared/format';
import { ROUTE_PLACES } from '../../../model/routes/places';
import {
  CARD_MARGIN,
  CARD_RADIUS,
  CARD_SHADOW,
  COLORS,
  FONTS,
} from '../../../shared/theme';
import { Button } from '../../../shared/ui/Button';
import { Icon } from '../../../shared/ui/Icon';
import { RouteSketch } from '../../../shared/ui/RouteSketch';
import { VehicleImage } from '../../../shared/ui/VehicleImage';
import { TRIP_FACTS } from '../../booking/config/bookingConfig';
import type { RideRequest } from '../../booking/presenter/useBookingPresenter';
import { metersPerSecondToKmh } from '../../rideMap/config/vehicleConfig';
import type { DriveProgress } from '../../rideMap/presenter/useRideMapPresenter';
import { ALMOST_THERE_METERS, FREE_WAIT_MS } from '../config/rideConfig';
import type { DriverOffer, RideFlow } from '../model/rideFlow';
import { roadAt } from '../model/tripRoads';
import { useCountdown } from '../presenter/useCountdown';
import type { RideActions } from '../presenter/useRidePresenter';
import { Avatar, DriverRow, Plate, VehicleProgress } from './parts';

interface CardProps {
  readonly request: RideRequest;
  readonly actions: RideActions;
}

interface FindingCardProps extends CardProps {
  readonly offer: DriverOffer | null;
}

interface DriverCardProps extends CardProps {
  readonly offer: DriverOffer;
}

interface DrivingCardProps extends DriverCardProps {
  readonly progress: DriveProgress;
}

interface WaitCardProps extends DriverCardProps {
  readonly secondsLeft: number;
}

const speedOf = ({ metersPerSecond }: DriveProgress) =>
  `${Math.round(metersPerSecondToKmh(metersPerSecond))} km/h`;

function FindingCard({ request, offer, actions }: FindingCardProps) {
  return (
    <View style={[styles.card, styles.gap]}>
      <View style={styles.finding}>
        <RouteSketch
          fraction={0}
          height={70}
          routeId={request.routeId}
          tone="dark"
        />
        <View style={styles.grow}>
          <Text style={styles.title}>
            {`Finding your ${request.option.name.toLowerCase()}`}
          </Text>
          <Text style={styles.muted}>
            {`Asking drivers near ${ROUTE_PLACES[request.routeId].driversNear}`}
          </Text>
        </View>
      </View>
      {offer && (
        <View style={styles.offer}>
          <Avatar driver={offer.driver} />
          <View style={styles.grow}>
            <Text style={styles.strong}>
              {`${offer.driver.firstName}, ${formatFare(request.fare)}`}
            </Text>
            <Text style={styles.small}>
              {`${offer.driver.rating} rating, ${
                TRIP_FACTS[request.routeId].pickupTime
              }`}
            </Text>
          </View>
          <Button
            label="Accept"
            onPress={actions.acceptOffer}
            style={styles.accept}
          />
        </View>
      )}
    </View>
  );
}

function ApproachingCard({ request, offer, progress }: DrivingCardProps) {
  const { metersLeft, secondsLeft, fraction } = progress;
  const title =
    metersLeft <= ALMOST_THERE_METERS
      ? 'Almost here'
      : formatDuration(secondsLeft);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={[styles.title, styles.grow]}>{title}</Text>
        <Plate plate={offer.plate} />
      </View>
      <Text style={styles.muted}>
        {`${formatDistance(metersLeft)} away, ${speedOf(progress)}`}
      </Text>
      <VehicleProgress fraction={fraction} vehicleId={request.option.id} />
      <View style={styles.divider} />
      <DriverRow driver={offer.driver} option={request.option} />
    </View>
  );
}

function DriverHereCard(props: WaitCardProps) {
  const { request, offer, actions, secondsLeft } = props;
  const { firstName } = offer.driver;
  return (
    <View style={[styles.card, styles.gap]}>
      <View style={styles.row}>
        <Text
          style={[styles.title, styles.grow]}
        >{`${firstName} is here`}</Text>
        <Text style={styles.timer}>{`${formatClock(secondsLeft)} free`}</Text>
      </View>
      <View style={styles.look}>
        <View style={[styles.grow, styles.lookText]}>
          <Text style={styles.muted}>Look for this plate</Text>
          <Plate plate={offer.plate} />
          <Text style={styles.small}>{request.option.vehicleLabel}</Text>
        </View>
        <VehicleImage vehicleId={request.option.id} width={128} />
      </View>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Text style={styles.strong}>Trip PIN</Text>
          <Text style={styles.muted}>{`Tell ${firstName} to start`}</Text>
        </View>
        <Text accessibilityLabel={`PIN ${offer.pin}`} style={styles.pin}>
          {offer.pin}
        </Text>
      </View>
      <Button
        label="I’m on my way"
        onPress={actions.startWalking}
        variant="lime"
      />
    </View>
  );
}

function WaitingCard(props: WaitCardProps) {
  const { request, offer, actions, secondsLeft } = props;
  const isOver = secondsLeft <= 0;
  const percentLeft = ((secondsLeft * 1000) / FREE_WAIT_MS) * 100;
  const isBike = request.option.id === 'bike';
  return (
    <View style={[styles.card, styles.waiting]}>
      <View style={[styles.waitLeft, { width: `${percentLeft}%` }]} />
      <View style={styles.waitContent}>
        <Text style={styles.strong}>
          {`${offer.driver.firstName} is waiting at the lime pin`}
        </Text>
        <Text accessibilityLabel="Free wait left" style={styles.countdown}>
          {formatClock(secondsLeft)}
        </Text>
        <Text style={styles.small}>
          {isOver
            ? 'Free wait is over.'
            : `of free wait left on ${ROUTE_PLACES[request.routeId].waitingOn}.`}
        </Text>
        <Button
          label={isBike ? 'I’m on the bike' : 'I’m in the car'}
          onPress={actions.enterVehicle}
          style={styles.waitButton}
        />
      </View>
    </View>
  );
}

function OnTripCard({ request, offer, progress }: DrivingCardProps) {
  const { metersLeft, secondsLeft, fraction } = progress;
  const title =
    metersLeft <= ALMOST_THERE_METERS
      ? 'Almost there'
      : formatDuration(secondsLeft);
  return (
    <View style={[styles.card, styles.trip]}>
      <View style={styles.sketch}>
        <RouteSketch
          fraction={fraction}
          height={104}
          routeId={request.routeId}
          tone="lime"
        />
      </View>
      <View style={styles.grow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.strong}>
          {`${formatDistance(metersLeft)} to ${
            ROUTE_PLACES[request.routeId].headingTo
          }`}
        </Text>
        <Text style={styles.muted}>{roadAt(request.routeId, fraction)}</Text>
        <Text style={styles.muted}>{speedOf(progress)}</Text>
        <View style={styles.divider} />
        <View style={styles.row}>
          <View style={styles.grow}>
            <Text style={styles.strong}>{offer.driver.firstName}</Text>
            <Text style={styles.muted}>{offer.plate}</Text>
          </View>
          <Text style={styles.strong}>{formatFare(request.fare)}</Text>
        </View>
      </View>
    </View>
  );
}

const RATINGS = [1, 2, 3, 4, 5];

function ArrivedCard({ request, offer, actions }: DriverCardProps) {
  // The rating is part of the demo and is not kept.
  const [rating, setRating] = useState(0);
  const { firstName } = offer.driver;
  return (
    <View style={[styles.card, styles.arrived]}>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Text style={styles.strong}>
            {ROUTE_PLACES[request.routeId].arrived}
          </Text>
          <Text style={styles.fare}>{formatFare(request.fare)}</Text>
          <Text style={styles.small}>{`Pay ${firstName} in cash`}</Text>
        </View>
        <RouteSketch
          fraction={1}
          height={86}
          routeId={request.routeId}
          tone="dark"
        />
      </View>
      <View style={styles.rating}>
        <Text style={[styles.strong, styles.grow]}>{`Rate ${firstName}`}</Text>
        {RATINGS.map(value => (
          <Pressable
            key={value}
            accessibilityLabel={`${value} stars`}
            accessibilityRole="button"
            hitSlop={5}
            onPress={() => setRating(value)}
          >
            <Icon name={value <= rating ? 'starFull' : 'star'} size={24} />
          </Pressable>
        ))}
      </View>
      <Button label="Done" onPress={actions.finish} />
    </View>
  );
}

interface RideCardProps {
  readonly flow: RideFlow;
  readonly progress: DriveProgress;
  readonly actions: RideActions;
}

/** The bottom card, which changes with every step of the ride. */
export function RideCard({ flow, progress, actions }: RideCardProps) {
  const secondsLeft = useCountdown(flow.freeWaitEndsAt);
  const { phase, request, offer } = flow;
  if (!request) {
    return null;
  }
  if (phase === 'finding' || !offer) {
    return <FindingCard actions={actions} offer={offer} request={request} />;
  }
  const props = { actions, offer, request };
  switch (phase) {
    case 'approaching':
      return <ApproachingCard {...props} progress={progress} />;
    case 'driverHere':
      return <DriverHereCard {...props} secondsLeft={secondsLeft} />;
    case 'waiting':
      return <WaitingCard {...props} secondsLeft={secondsLeft} />;
    case 'onTrip':
      return <OnTripCard {...props} progress={progress} />;
    case 'arrived':
      return <ArrivedCard {...props} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  card: {
    ...CARD_SHADOW,
    backgroundColor: COLORS.surface,
    borderRadius: CARD_RADIUS,
    bottom: CARD_MARGIN,
    left: CARD_MARGIN,
    padding: 18,
    position: 'absolute',
    right: CARD_MARGIN,
  },
  gap: { gap: 12 },
  row: { alignItems: 'center', flexDirection: 'row' },
  grow: { flex: 1 },
  title: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 28,
    letterSpacing: -0.6,
    lineHeight: 34,
  },
  strong: { ...FONTS.strong, color: COLORS.text, fontSize: 14, lineHeight: 19 },
  small: { ...FONTS.body, color: COLORS.text, fontSize: 13, lineHeight: 18 },
  muted: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 12.5,
    lineHeight: 18,
  },
  divider: {
    backgroundColor: COLORS.border,
    height: StyleSheet.hairlineWidth * 2,
    marginVertical: 10,
  },
  finding: { alignItems: 'center', flexDirection: 'row', gap: 16, padding: 4 },
  offer: {
    alignItems: 'center',
    backgroundColor: COLORS.lime,
    borderRadius: 24,
    flexDirection: 'row',
    gap: 10,
    padding: 10,
  },
  accept: { minHeight: 48 },
  timer: {
    ...FONTS.strong,
    backgroundColor: COLORS.panel,
    borderRadius: 14,
    color: COLORS.text,
    fontSize: 13,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  look: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: 24,
    flexDirection: 'row',
    paddingLeft: 14,
    paddingRight: 6,
  },
  lookText: { alignItems: 'flex-start', gap: 4, paddingVertical: 10 },
  pin: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 28,
    letterSpacing: 7,
  },
  waiting: { backgroundColor: COLORS.panel, overflow: 'hidden', padding: 0 },
  waitLeft: {
    backgroundColor: COLORS.lime,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
  },
  waitContent: { padding: 18 },
  countdown: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 84,
    fontVariant: ['tabular-nums'],
    letterSpacing: -4,
    lineHeight: 92,
  },
  waitButton: { marginTop: 12 },
  trip: { flexDirection: 'row', gap: 14, padding: 12 },
  sketch: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: 24,
    justifyContent: 'center',
    width: 86,
  },
  arrived: { backgroundColor: COLORS.lime, gap: 12 },
  fare: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 48,
    letterSpacing: -2,
    lineHeight: 56,
  },
  rating: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
