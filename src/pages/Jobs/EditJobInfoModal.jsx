import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useUpdateJobMutation } from '../../api/jobs';
import { toast } from 'react-toastify';
import { formatNumber, parseNumber } from '../../utils/format';
import { useEffect, useState } from 'react';
import { JOB_CATEGORY_OPTIONS, JOB_LEVEL_OPTIONS, JOB_RESPONSIBLE_ROLE_OPTIONS } from '../../utils/enums';


const jobInfoSchema = z.object({
    name: z.string().min(1, 'Tên hạng mục là bắt buộc'),
    nickname: z.string().max(120, 'Nickname không được vượt quá 120 ký tự').optional().default(''),
    code: z.string().min(1, 'Mã hạng mục là bắt buộc'),
    costPrice: z.string().transform((val) => val.replace(/[^0-9,.]/g, '')).optional().default('0'),
    vinicoin: z.string().transform((val) => val.replace(/[^0-9,.]/g, '')).optional().default('0'),
    timeToComplete: z.string().transform((val) => val.replace(/[^0-9.]/g, '')).optional().default('0'),
    description: z.string().max(5000, 'Mô tả công việc không được vượt quá 5000 ký tự').optional().default(''),
    sampleDocumentUrl: z.string().trim().max(2048, 'Link tài liệu mẫu không được vượt quá 2048 ký tự').refine((val) => !val || /^https?:\/\/\S+$/i.test(val), 'Link tài liệu mẫu phải bắt đầu bằng http:// hoặc https://').optional().default(''),
    level: z.enum(JOB_LEVEL_OPTIONS.map(({ value }) => value)).default('A'),
    responsibleRole: z.enum([
        'CONTENT_CREATOR',
        'EDITOR',
        'DESIGNER',
        'CAMERAMAN',
        'ACCOUNT',
        'VIDEO_EDITOR',
        'SOCIAL_MEDIA_MANAGER',
        'PROJECT_MANAGER'
    ]).or(z.literal('')).optional().default(''),
    isBriefVideo: z.boolean().optional().default(false),
    isQuotationItem: z.boolean().optional().default(true),
    categories: z.array(z.string()).optional().default([]),
});

export const EditJobInfoModal = ({ isOpen, onClose, job }) => {
    const [updateJob, { isLoading }] = useUpdateJobMutation();
    const [isAiRelated, setIsAiRelated] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(jobInfoSchema),
        defaultValues: {
            name: '',
            nickname: '',
            code: '',
            costPrice: '',
            vinicoin: '',
            timeToComplete: '',
            description: '',
            sampleDocumentUrl: '',
            level: 'A',
            responsibleRole: '',
            isBriefVideo: false,
            isQuotationItem: true,
            categories: [],
        },
    });

    useEffect(() => {
        if (isOpen && job) {
            setIsAiRelated(Boolean(job.isBriefVideo));
            reset({
                name: job.name,
                nickname: job.nickname || '',
                code: job.code,
                costPrice: String(Number(job.costPrice ?? 0)),
                vinicoin: String(job.vinicoin || '0'),
                timeToComplete: String(job.timeToComplete || '0'),
                description: job.description || '',
                sampleDocumentUrl: job.sampleDocumentUrl || '',
                level: job.level || 'A',
                responsibleRole: job.responsibleRole || '',
                isBriefVideo: Boolean(job.isBriefVideo),
                isQuotationItem: job.isQuotationItem !== false,
                categories: Array.isArray(job.categories) ? job.categories : [],
            });
        }
    }, [isOpen, job, reset]);

    // const costPriceValue = watch('costPrice');
    // const vinicoinValue = watch('vinicoin');
    // const timeToCompleteValue = watch('timeToComplete');
    // const isBriefVideoValue = watch('isBriefVideo');

    // useEffect(() => {
    //     if (isBriefVideoValue) setValue('isQuotationItem', false);
    // }, [isBriefVideoValue, setValue]);
    const costPriceValue = watch('costPrice');
    const vinicoinValue = watch('vinicoin');
    const timeToCompleteValue = watch('timeToComplete');
    const categoriesValue = watch('categories');

    const toggleCategory = (value) => {
        const current = categoriesValue || [];
        if (current.includes(value)) {
            setValue('categories', current.filter((c) => c !== value));
        } else {
            setValue('categories', [...current, value]);
        }
    };

    const handleAiRelatedChange = (checked) => {
        setIsAiRelated(checked);
        if (!checked) {
            setValue('isBriefVideo', false);
            setValue('isQuotationItem', true);
        }
    };

    const onSubmit = async (data) => {
        try {
            await updateJob({
                id: job.id,
                ...data,
                nickname: data.nickname?.trim() || null,
                responsibleRole: data.responsibleRole || null,
                costPrice: parseNumber(data.costPrice),
                vinicoin: parseNumber(data.vinicoin),
                timeToComplete: parseFloat(data.timeToComplete || '0'),
            }).unwrap();
            toast.success('Cập nhật thông tin hạng mục thành công');
            onClose();
        } catch (err) {
            toast.error(err?.data?.message || 'Có lỗi xảy ra khi cập nhật hạng mục');
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Chỉnh Sửa Thông Tin Hạng Mục" size="lg">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                        <Input
                            label="Tên hạng mục *"
                            {...register('name')}
                            error={errors.name?.message}
                            placeholder="Ví dụ: Quay phim chính, Edit video..."
                        />
                    </div>
                    <Input
                        label="Nickname mặc định"
                        {...register('nickname')}
                        error={errors.nickname?.message}
                        placeholder="Ví dụ: video"
                    />
                    <Input
                        label="Mã hạng mục *"
                        {...register('code')}
                        error={errors.code?.message}
                        placeholder="Ví dụ: VID, DES..."
                    />
                    <Input
                        label="Giá vốn"
                        {...register('costPrice')}
                        value={formatNumber(costPriceValue)}
                        onChange={(e) => {
                            const rawValue = e.target.value.replace(/[^0-9,]/g, '').replace(/(,.*),/g, '$1');
                            setValue('costPrice', rawValue);
                        }}
                        error={errors.costPrice?.message}
                        placeholder="0"
                        suffix="VNĐ"
                    />
                    <Input
                        label="Vinicoin"
                        {...register('vinicoin')}
                        value={formatNumber(vinicoinValue)}
                        onChange={(e) => {
                            const rawValue = e.target.value.replace(/[^0-9,]/g, '').replace(/(,.*),/g, '$1');
                            setValue('vinicoin', rawValue);
                        }}
                        error={errors.vinicoin?.message}
                        placeholder="0"
                        suffix="VNĐ"
                    />
                    <Input
                        label="Thời gian hoàn thành (theo giờ)"
                        {...register('timeToComplete')}
                        value={timeToCompleteValue}
                        onChange={(e) => {
                            const rawValue = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
                            setValue('timeToComplete', rawValue);
                        }}
                        error={errors.timeToComplete?.message}
                        placeholder="Số giờ dự kiến để hoàn thành"
                    />
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Level
                        </label>
                        <select
                            {...register('level')}
                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        >
                            {JOB_LEVEL_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {errors.level && (
                            <p className="mt-1 text-sm text-red-600 font-medium">{errors.level.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Phụ trách
                        </label>
                        <select
                            {...register('responsibleRole')}
                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        >
                            <option value="">Chưa xác định</option>
                            {JOB_RESPONSIBLE_ROLE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {errors.responsibleRole && (
                            <p className="mt-1 text-sm text-red-600 font-medium">{errors.responsibleRole.message}</p>
                        )}
                    </div>
                    <div className="md:col-span-2">
                        <Input
                            label="Tài liệu mẫu (Link)"
                            {...register('sampleDocumentUrl')}
                            error={errors.sampleDocumentUrl?.message}
                            placeholder="https://..."
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Mô tả công việc
                        </label>
                        <textarea
                            {...register('description')}
                            rows={4}
                            placeholder="Mô tả chi tiết nội dung công việc..."
                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm resize-y"
                        />
                        {errors.description && (
                            <p className="mt-1 text-sm text-red-600 font-medium">{errors.description.message}</p>
                        )}
                    </div>
                </div>

                <div className="space-y-3">
                    <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700">
                        <input
                            type="checkbox"
                            checked={isAiRelated}
                            onChange={(e) => handleAiRelatedChange(e.target.checked)}
                            className="h-4 w-4 accent-blue-600"
                        />
                        Công việc liên quan tới AI
                    </label>

                    {isAiRelated && (
                        <div className="grid grid-cols-1 gap-3 pl-4 md:grid-cols-2">
                            <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
                                <input type="checkbox" {...register('isBriefVideo')} className="h-4 w-4 accent-blue-600" />
                                Yêu cầu nhập brief video
                            </label>
                            <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
                                {/* <input type="checkbox" {...register('isQuotationItem')} disabled={isBriefVideoValue} className="h-4 w-4 accent-blue-600 disabled:opacity-50" /> */}
                                <input type="checkbox" {...register('isQuotationItem')} className="h-4 w-4 accent-blue-600" />
                                Được tính vào giá vốn dịch vụ
                            </label>
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Category</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {JOB_CATEGORY_OPTIONS.map((option) => (
                            <label
                                key={option.value}
                                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 cursor-pointer"
                            >
                                <input
                                    type="checkbox"
                                    checked={(categoriesValue || []).includes(option.value)}
                                    onChange={() => toggleCategory(option.value)}
                                    className="h-4 w-4 accent-blue-600"
                                />
                                {option.label}
                            </label>
                        ))}
                    </div>
                    {(categoriesValue || []).length === 0 && (
                        <p className="text-xs text-gray-400 italic">Chưa xác định</p>
                    )}
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t mt-6">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button type="submit" isLoading={isLoading}>
                        Lưu Thay Đổi
                    </Button>
                </div>
            </form>
        </Modal>
    );
};
