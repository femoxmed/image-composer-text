import type React from 'react';
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Montserrat, Open_Sans } from 'next/font/google';
import './globals.css';

export const metadata: Metadata = {
	title: 'Image Text Composer',
	description: 'Image Text Composer',
	generator: 'image-text-composer',
};

const montserrat = Montserrat({
	subsets: ['latin'],
	display: 'swap',
	variable: '--font-montserrat',
	weight: ['400', '600', '700', '900'],
});

const openSans = Open_Sans({
	subsets: ['latin'],
	display: 'swap',
	variable: '--font-open-sans',
	weight: ['400', '500', '600'],
});

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang='en'
			className={`${montserrat.variable} ${openSans.variable} antialiased`}
			suppressHydrationWarning={true}>
			<head>
				<style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
			</head>
			<body>{children}</body>
		</html>
	);
}
