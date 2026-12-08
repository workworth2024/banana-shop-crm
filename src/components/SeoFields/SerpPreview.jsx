// Mimics how the page would look in a Google search result / Chrome tab — just visual
// feedback for the admin, not pixel-perfect.
const SerpPreview = ({ title, description, url }) => {
  const displayTitle = title?.trim() || 'Заголовок страницы';
  const displayDesc = description?.trim() || 'Описание появится здесь...';
  const truncatedTitle = displayTitle.length > 60 ? `${displayTitle.slice(0, 57)}...` : displayTitle;
  const truncatedDesc = displayDesc.length > 160 ? `${displayDesc.slice(0, 157)}...` : displayDesc;

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem 1.25rem', backgroundColor: 'white', fontFamily: 'arial, sans-serif' }}>
      <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.6rem' }}>
        Превью в Google
      </div>
      <div style={{ fontSize: '0.78rem', color: '#202124', marginBottom: '2px' }}>
        {url}
      </div>
      <div style={{ fontSize: '1.15rem', color: '#1a0dab', marginBottom: '2px', lineHeight: 1.3 }}>
        {truncatedTitle}
      </div>
      <div style={{ fontSize: '0.85rem', color: '#4d5156', lineHeight: 1.4 }}>
        {truncatedDesc}
      </div>
    </div>
  );
};

export default SerpPreview;
