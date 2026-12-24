declare module '*.css';
declare module '*.svg' {
  const content: import('next/image').StaticImageData;
  export default content;
}
declare module 'react-jss/lib/JssProvider';
declare module 'union-class-names';
declare module 'moment-timezone/builds/moment-timezone-with-data-1970-2030' {
  // eslint-disable-next-line no-restricted-imports
  import moment from 'moment-timezone';
  // eslint-disable-next-line no-barrel-files/no-barrel-files
  export default moment;
}
declare module '@ckeditor/ckeditor5-inspector';
