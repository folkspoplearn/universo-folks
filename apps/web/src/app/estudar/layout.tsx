import { StudyShell } from '@/components/shells';
import './proto.css';

export default function EstudarLayout({ children }: LayoutProps<'/estudar'>) {
  return <StudyShell>{children}</StudyShell>;
}
