import { redirect } from 'next/navigation';

export default function PersonDetailRedirect() {
  redirect('/members');
}
