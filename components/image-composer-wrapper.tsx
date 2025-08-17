'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Upload, RotateCcw, Sparkles } from 'lucide-react';
import { ImageCanvas } from '@/components/image-canvas';

export function ImageComposerWrapper() {
	const [backgroundImage, setBackgroundImage] =
		useState<HTMLImageElement | null>(null);
	const [canvasDimensions, setCanvasDimensions] = useState({
		width: 800,
		height: 600,
	});
	const [imageMetadata, setImageMetadata] = useState<{
		fileName?: string;
		fileSize?: number;
		fileType?: string;
	}>({});
	const [isLoading, setIsLoading] = useState(true);
	const fileInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const restoreFromLocalStorage = () => {
			if (typeof window === 'undefined') return;

			try {
				const savedState = localStorage.getItem('image-text-composer-autosave');
				if (savedState) {
					const parsedState = JSON.parse(savedState);

					if (parsedState.backgroundImageData) {
						const img = new Image();
						img.onload = () => {
							setBackgroundImage(img);
							setCanvasDimensions({
								width: parsedState.canvasDimensions?.width || img.width,
								height: parsedState.canvasDimensions?.height || img.height,
							});
							setImageMetadata({
								fileName:
									parsedState.imageMetadata?.fileName || 'Restored Image',
								fileSize: parsedState.imageMetadata?.fileSize,
								fileType: parsedState.imageMetadata?.fileType || 'image/png',
							});
							setIsLoading(false);
						};
						img.onerror = () => {
							console.warn('Failed to restore background image');
							setIsLoading(false);
						};
						img.src = parsedState.backgroundImageData;
					} else {
						setIsLoading(false);
					}
				} else {
					setIsLoading(false);
				}
			} catch (error) {
				console.error('Error restoring from localStorage:', error);
				setIsLoading(false);
			}
		};

		restoreFromLocalStorage();
	}, []);

	const handleImageUpload = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const file = event.target.files?.[0];
			if (!file || !file.type.includes('png')) {
				alert('Please upload a PNG image only.');
				return;
			}

			setImageMetadata({
				fileName: file.name,
				fileSize: file.size,
				fileType: file.type,
			});

			const img = new Image();
			img.onload = () => {
				setBackgroundImage(img);
				setCanvasDimensions({ width: img.width, height: img.height });
			};
			img.src = URL.createObjectURL(file);
		},
		[],
	);

	const handleReset = useCallback(() => {
		setBackgroundImage(null);
		setCanvasDimensions({ width: 800, height: 600 });
		setImageMetadata({});
		localStorage.removeItem('image-text-composer-autosave');
		if (fileInputRef.current) {
			fileInputRef.current.value = '';
		}
	}, []);

	const triggerFileInput = () => {
		fileInputRef.current?.click();
	};

	if (isLoading) {
		return (
			<div className='min-h-screen gradient-bg flex items-center justify-center'>
				<div className='text-center'>
					<div className='w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4'></div>
					<p className='text-muted-foreground'>Loading your design...</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen gradient-bg'>
			<div className='max-w-7xl mx-auto p-6'>
				{/* Header */}
				<div className='mb-8 text-center'>
					<div className='flex items-center justify-center gap-3 mb-4'>
						<div className='p-3 bg-accent/10 rounded-xl'>
							<Sparkles className='w-8 h-8 text-accent' />
						</div>
						<h1 className='text-4xl font-black text-foreground font-[family-name:var(--font-montserrat)]'>
							Image Text Composer
						</h1>
					</div>
					<p className='text-lg text-muted-foreground font-[family-name:var(--font-open-sans)] max-w-2xl mx-auto'>
						Edit you PNG images with beautiful text overlays and effects.
					</p>
				</div>

				{/* Toolbar */}
				<Card className='gradient-card hover-lift p-6 mb-8 border-0'>
					<div className='flex items-center justify-center gap-6'>
						<Button
							onClick={triggerFileInput}
							className='flex items-center gap-3 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl transition-all duration-200 hover:scale-105'>
							<Upload className='w-5 h-5' />
							Upload PNG Image
						</Button>
						<Button
							variant='outline'
							onClick={handleReset}
							className='flex items-center gap-3 px-6 py-3 border-2 border-border hover:border-accent hover:text-white hover:bg-accent active:text-white active:bg-accent font-semibold rounded-xl transition-all duration-200 hover:scale-105 bg-transparent [&>svg]:hover:text-white [&>svg]:active:text-white'>
							<RotateCcw className='w-5 h-5' />
							Reset Project
						</Button>
						<input
							ref={fileInputRef}
							type='file'
							accept='.png,image/png'
							onChange={handleImageUpload}
							className='hidden'
						/>
					</div>
				</Card>

				{/* Canvas Area */}
				<div className='flex gap-8'>
					{/* Main Canvas */}
					<div className='flex-1'>
						<Card className='gradient-card hover-lift p-8 border-0'>
							{backgroundImage ? (
								<ImageCanvas
									backgroundImage={backgroundImage}
									width={canvasDimensions.width}
									height={canvasDimensions.height}
									fileName={imageMetadata.fileName}
									fileSize={imageMetadata.fileSize}
									fileType={imageMetadata.fileType}
								/>
							) : (
								<div className='flex items-center justify-center h-96 border-2 border-dashed border-accent/30 rounded-2xl bg-gradient-to-br from-accent/5 to-secondary/5'>
									<div className='text-center p-8'>
										<div className='mb-6 relative'>
											<div className='w-20 h-20 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto'>
												<Upload className='w-10 h-10 text-accent' />
											</div>
										</div>
										<h3 className='text-2xl font-bold text-foreground mb-3 font-[family-name:var(--font-montserrat)]'>
											Upload a PNG image to get started
										</h3>
										<p className='text-muted-foreground mb-6 font-[family-name:var(--font-open-sans)] max-w-md mx-auto'>
											The canvas will automatically match your image dimensions
											and you can start adding beautiful text overlays
										</p>
										<Button
											onClick={triggerFileInput}
											className='px-8 py-3 bg-accent hover:bg-accent/90 text-accent-foreground font-semibold rounded-xl transition-all duration-200 hover:scale-105'>
											Choose PNG File
										</Button>
									</div>
								</div>
							)}
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
}
