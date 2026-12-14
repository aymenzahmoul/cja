/**
 * Couche de compatibilité : les écrans de l'ERP importent depuis "@/components/ui".
 * Toutes les primitives proviennent désormais du design system réel (@/components/ds).
 * Pour les nouveaux écrans, préférez `import { ... } from "@/components/ds"`.
 */
export {
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardHeader,
  Checkbox,
  Empty,
  Field,
  Icon,
  IconButton,
  InfoRow,
  Input,
  Kbd,
  Money,
  PageHeader,
  Pagination,
  Progress,
  Select,
  Skeleton,
  Stat,
  StatusBadge,
  Steps,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
  cn,
} from "./ds/primitives";
