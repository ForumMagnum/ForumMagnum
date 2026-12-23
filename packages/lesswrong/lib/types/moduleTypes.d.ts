declare module '*.css';
declare module '*.svg' {
  const content: import('next/image').StaticImageData;
  export default content;
}
declare module 'react-jss/lib/JssProvider';
declare module 'union-class-names';
declare module '@ckeditor/ckeditor5-inspector';
