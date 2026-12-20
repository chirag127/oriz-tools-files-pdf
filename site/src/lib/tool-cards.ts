// Kit LinkCard items for the PDF tools (icon, one-line description, badge, arrow). Rendered as static HTML.
import type { LinkCardItem } from '@chirag127/oriz-shell/react';
import {
  ArrowUpDownIcon,
  FileImageIcon,
  FileOutputIcon,
  FilePlusIcon,
  FileTextIcon,
  HashIcon,
  LayersIcon,
  LockIcon,
  LockOpenIcon,
  Minimize2Icon,
  RotateCwIcon,
  ScissorsIcon,
  SignatureIcon,
  StampIcon,
  TagsIcon,
  Trash2Icon,
} from 'lucide-react';
import type { PdfToolDef } from './tools';

const ICONS: Record<PdfToolDef['icon'], LinkCardItem['icon']> = {
  layers: LayersIcon,
  scissors: ScissorsIcon,
  minimize: Minimize2Icon,
  image: FileImageIcon,
  'file-plus': FilePlusIcon,
  rotate: RotateCwIcon,
  trash: Trash2Icon,
  'file-output': FileOutputIcon,
  'arrow-up-down': ArrowUpDownIcon,
  hash: HashIcon,
  stamp: StampIcon,
  lock: LockIcon,
  'lock-open': LockOpenIcon,
  signature: SignatureIcon,
  tags: TagsIcon,
  'file-text': FileTextIcon,
};

export function toolCards(tools: readonly PdfToolDef[], withBadge = true): LinkCardItem[] {
  return tools.map((tool) => ({
    title: tool.name,
    href: tool.href,
    description: tool.tagline,
    icon: ICONS[tool.icon],
    badge: withBadge ? tool.badge : undefined,
    arrow: true,
  }));
}
