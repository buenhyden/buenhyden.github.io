import React from 'react';

type ContactChannelIconKind = 'email' | 'phone' | 'linkedin' | 'github' | 'globe';
interface ContactChannelItem {
    id: string;
    icon?: ContactChannelIconKind;
    label: string;
    displayValue: string;
    href: string;
    note?: string;
    external?: boolean;
    copyValue?: string;
}
interface ContactChannelsCardProps {
    kicker?: string;
    heading: string;
    description?: string;
    headerAction?: React.ReactNode;
    channels: readonly ContactChannelItem[];
    /** Optional declarative toggle for phone channels in reusable business/service skins (default: true) */
    showPhone?: boolean;
    copyLabel?: string;
    copiedLabel?: string;
    className?: string;
}
/**
 * `<ContactChannelsCard />` (`@buenhyden/design-system/patterns/ContactChannelsCard`)
 * Domain-agnostic contact & inquiry directory supporting mailto/tel/external links
 * and 1-click clipboard copy feedback.
 */
declare function ContactChannelsCard({ kicker, heading, description, headerAction, channels, showPhone, copyLabel, copiedLabel, className, }: ContactChannelsCardProps): React.JSX.Element;

export { type ContactChannelIconKind, type ContactChannelItem, ContactChannelsCard, type ContactChannelsCardProps };
