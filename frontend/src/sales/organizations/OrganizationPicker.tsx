import type { ControlProps } from '@/shared/ui/Field';
import { Picker } from '@/shared/ui/Picker';
import { findOrganizations, type OrganizationOption } from './api';

interface Props extends Partial<ControlProps> {
  value: OrganizationOption | null;
  onChange: (organization: OrganizationOption | null) => void;
  placeholder?: string;
}

export function OrganizationPicker({ placeholder = 'Choose an organization', ...rest }: Props) {
  return (
    <Picker
      find={findOrganizations}
      findKey={['organizations', 'options']}
      placeholder={placeholder}
      {...rest}
    />
  );
}
